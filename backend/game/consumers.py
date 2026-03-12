import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import User
from .models import Word, GameSession, Score
from .utils import RUSSIAN_ALPHABET, get_random_word, get_letter_index, get_temperature
import random

# Состояния игровых комнат
room_states = {}

class GameConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_name = self.scope['url_route']['kwargs']['room_name']
        self.room_group_name = f'game_{self.room_name}'

        if self.room_name not in room_states:
            await self._init_room()
        else:
            room = room_states[self.room_name]
            if room['game_over']:
                await self._init_room()
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'game_message',
                        'data': {'type': 'new_game_started'}
                    }
                )

        room_states[self.room_name]['active_connections'] += 1

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()

    async def _init_room(self):
        """Инициализация новой комнаты с новым словом."""
        word_text = get_random_word()
        room_states[self.room_name] = {
            'word': word_text.upper(),
            'player_stats': {},
            'game_over': False,
            'active_connections': 0,
        }
        session = await self.save_word_to_db(word_text)
        room_states[self.room_name]['session_id'] = session.id

    async def disconnect(self, close_code):
        if self.room_name in room_states:
            room_states[self.room_name]['active_connections'] -= 1
            if room_states[self.room_name]['active_connections'] <= 0:
                del room_states[self.room_name]

        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    @database_sync_to_async
    def save_word_to_db(self, text):
        word_obj, _ = Word.objects.get_or_create(text=text.upper())
        session = GameSession.objects.create(word=word_obj)
        return session

    @database_sync_to_async
    def save_score(self, username, points, session_id):
        try:
            user = User.objects.get(username=username)
            session = GameSession.objects.get(id=session_id)
            Score.objects.create(user=user, points=points, game_session=session)
        except (User.DoesNotExist, GameSession.DoesNotExist):
            pass

    async def receive(self, text_data):
        data = json.loads(text_data)
        action = data.get('action')
        user_name = data.get('user_name', 'Аноним')
        room = room_states.get(self.room_name)

        if not room:
            return

        if action == 'join':
            if user_name not in room['player_stats']:
                room['player_stats'][user_name] = {
                    'revealed_letters': [False] * len(room['word']),
                    'attempts': 6,
                    'is_out': False,
                    'total_points': 0,
                }
            
            player = room['player_stats'][user_name]
            if player['is_out']:
                await self.send(text_data=json.dumps({
                    'type': 'player_out',
                    'message': 'Вы уже выбыли из этой игры.'
                }))
            
            await self.send_personal_state(user_name)
            return

        # --- Новая игра ---
        if action == 'new_game':
            await self._init_room()
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'game_message',
                    'data': {'type': 'new_game_started'}
                }
            )
            return

        if room['game_over']:
            return

        player = room['player_stats'].get(user_name)
        if not player or player['is_out']:
            return

        try:
            current_personal_pos = player['revealed_letters'].index(False)
        except ValueError:
            return

        if action == 'guess_letter':
            letter = data.get('letter', '').upper()
            if not letter:
                return

            pos = current_personal_pos
            target_letter = room['word'][pos]
            guessed_idx = get_letter_index(letter)
            target_idx = get_letter_index(target_letter)

            temp = get_temperature(guessed_idx, target_idx)
            is_correct = (temp == "correct")
            player['attempts'] -= 1

            if is_correct:
                points = 100 - (5 - player['attempts']) * 15
                if points < 10:
                    points = 10
                player['revealed_letters'][pos] = True
                player['total_points'] += points
                player['attempts'] = 6

                session_id = room.get('session_id')
                if session_id:
                    await self.save_score(user_name, points, session_id)

            elif player['attempts'] <= 0:
                player['is_out'] = True
                await self.send(text_data=json.dumps({
                    'type': 'player_out',
                    'message': 'Вы израсходовали попытки на эту букву!'
                }))

            await self.send(text_data=json.dumps({
                'type': 'guess_result',
                'letter': letter,
                'position': pos,
                'temperature': temp,
                'attempts_left': player['attempts'],
                'is_correct': is_correct,
                'is_out': player['is_out'],
                'next_pos': pos + (1 if is_correct else 0)
            }))

            if is_correct:
                await self.send_personal_state(user_name)

            if is_correct and all(player['revealed_letters']):
                room['game_over'] = True
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'game_message',
                        'data': {
                            'type': 'winner',
                            'user_name': user_name,
                            'word': room['word'],
                            'points': player['total_points']
                        }
                    }
                )

    async def send_personal_state(self, user_name):
        room = room_states.get(self.room_name)
        if not room:
            return
            
        player = room['player_stats'].get(user_name)
        if not player:
            return

        try:
            current_pos = player['revealed_letters'].index(False)
        except ValueError:
            current_pos = len(room['word'])

        state = {
            'type': 'state',
            'word_length': len(room['word']),
            'revealed_letters': [
                room['word'][i] if player['revealed_letters'][i] else None
                for i in range(len(room['word']))
            ],
            'alphabet': RUSSIAN_ALPHABET,
            'is_finished': room['game_over'],
            'current_pos': current_pos,
        }
        await self.send(text_data=json.dumps(state))

    async def game_message(self, event):
        await self.send(text_data=json.dumps(event['data']))
