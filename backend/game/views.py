from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from django.db.models import Sum
from .models import Score


@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    username = request.data.get('username')
    password = request.data.get('password')
    email = request.data.get('email', '')

    if not username or not password:
        return Response({'error': 'Логин и пароль обязательны'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(username=username).exists():
        return Response({'error': 'Пользователь уже существует'}, status=status.HTTP_400_BAD_REQUEST)

    user = User.objects.create_user(username=username, password=password, email=email)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({'token': token.key, 'username': user.username}, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    username = request.data.get('username')
    password = request.data.get('password')

    user = authenticate(username=username, password=password)
    if user:
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'username': user.username})
    else:
        return Response({'error': 'Неверные данные для входа'}, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['GET'])
@permission_classes([AllowAny])
def leaderboard(request):
    """Топ-20 игроков по сумме очков."""
    top_players = (
        Score.objects
        .values('user__username')
        .annotate(total_points=Sum('points'))
        .order_by('-total_points')[:20]
    )
    data = [
        {'username': entry['user__username'], 'total_points': entry['total_points']}
        for entry in top_players
    ]
    return Response(data)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_rooms(request):
    """Возвращает список из 10 комнат с их текущим статусом."""
    from .consumers import room_states
    
    rooms_data = []
    # 10 фиксированных комнат
    for i in range(1, 11):
        room_id = f"room_{i}"
        room = room_states.get(room_id)
        
        status_text = "Свободна"
        players_count = 0
        
        if room:
            # Считаем только активных игроков (не выбывших)
            active_players = sum(1 for p in room['player_stats'].values() if not p['is_out'])
            players_count = active_players
            
            if room['game_over']:
                status_text = "Игра окончена"
            elif active_players > 0:
                status_text = "Идет игра"
            else:
                status_text = "Ожидание игроков"
                
        rooms_data.append({
            'id': room_id,
            'name': f"Комната {i}",
            'status': status_text,
            'players': players_count
        })
        
    return Response(rooms_data)
