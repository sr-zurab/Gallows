import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import Keyboard from './components/Keyboard';
import GameField from './components/GameField';
import RoomSelection from './components/RoomSelection';

const API_URL = '/api';

const App = () => {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  const [roomId, setRoomId] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [isOut, setIsOut] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [winnerInfo, setWinnerInfo] = useState(null);

  const ws = useRef(null);
  const reconnectTimer = useRef(null);

  /* ---------- Auth ---------- */
  const handleAuth = async () => {
    if (!usernameInput || !passwordInput) { setAuthError('Введите логин и пароль'); return; }
    setLoading(true);
    setAuthError('');
    try {
      const endpoint = authMode === 'login' ? '/login/' : '/register/';
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput, password: passwordInput })
      });
      const data = await response.json();
      if (response.ok) {
        setUser(data);
      } else {
        setAuthError(data.error || 'Ошибка');
      }
    } catch {
      setAuthError('Сервер недоступен');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    if (ws.current) ws.current.close();
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    setUser(null);
    setRoomId(null);
    setGameState(null);
    setLastResult(null);
    setIsOut(false);
    setWinnerInfo(null);
  };

  const handleLeaveRoom = () => {
    if (ws.current) ws.current.close();
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    ws.current = null;
    setRoomId(null);
    setGameState(null);
    setLastResult(null);
    setIsOut(false);
    setWinnerInfo(null);
  };

  /* ---------- WebSocket ---------- */
  useEffect(() => {
    if (!user || !roomId) return;

    let alive = true;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const socket = new WebSocket(`${protocol}//${host}/ws/game/${roomId}/`);

      socket.onopen = () => {
        socket.send(JSON.stringify({ action: 'join', user_name: user.username }));
      };

      socket.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.type === 'state') {
          setGameState(data);
        } else if (data.type === 'guess_result') {
          setLastResult(data);
          if (data.is_out) setIsOut(true);
        } else if (data.type === 'player_out') {
          setIsOut(true);
        } else if (data.type === 'winner') {
          setWinnerInfo(data);
          setIsOut(false);
          setLastResult(null);
        } else if (data.type === 'new_game_started') {
          setGameState(null);
          setLastResult(null);
          setIsOut(false);
          setWinnerInfo(null);
        }
      };

      socket.onclose = () => {
        if (alive && roomId) {
          reconnectTimer.current = setTimeout(connect, 3000);
        }
      };

      socket.onerror = () => socket.close();

      ws.current = socket;
    };

    connect();

    return () => {
      alive = false;
      if (ws.current) ws.current.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, [user, roomId]);

  /* ---------- New game ---------- */
  const handleNewGame = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ action: 'new_game', user_name: user.username }));
      setWinnerInfo(null);
      setLastResult(null);
      setIsOut(false);
    }
  };

  /* ========== AUTH SCREEN ========== */
  if (!user) {
    return (
      <View style={[styles.container, styles.sketchyBorder, styles.paper]}>
        <Text style={styles.title}>🪢 Виселица</Text>
        <Text style={styles.subtitle}>
          {authMode === 'login' ? 'Вход в игру' : 'Создание аккаунта'}
        </Text>
        <TextInput
          style={[styles.input, styles.sketchyBorder]}
          placeholder="Логин"
          value={usernameInput}
          onChangeText={setUsernameInput}
        />
        <TextInput
          style={[styles.input, styles.sketchyBorder]}
          placeholder="Пароль"
          secureTextEntry
          value={passwordInput}
          onChangeText={setPasswordInput}
        />
        {authError ? <Text style={styles.errorText}>{authError}</Text> : null}
        <TouchableOpacity style={[styles.button, styles.sketchyBorder]} onPress={handleAuth}>
          {loading
            ? <ActivityIndicator color="#000" />
            : <Text style={styles.buttonText}>{authMode === 'login' ? 'Войти' : 'Создать аккаунт'}</Text>
          }
        </TouchableOpacity>
        <TouchableOpacity onPress={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthError(''); }}>
          <Text style={styles.toggleText}>
            {authMode === 'login' ? 'Нет аккаунта? Регистрация' : 'Уже есть аккаунт? Вход'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  /* ========== ROOM SELECTION SCREEN ========== */
  if (!roomId) {
    return (
      <RoomSelection
        user={user}
        onJoinRoom={(id) => setRoomId(id)}
        onLogout={handleLogout}
      />
    );
  }

  /* ========== GAME SCREEN ========== */
  return (
    <ScrollView contentContainerStyle={styles.gameContainer}>
      <View style={styles.header}>
        <View>
          <Text style={styles.userLabel}>Игрок: {user.username}</Text>
          <Text style={styles.roomLabel}>Комната: {roomId.replace('room_', '')}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
          {isOut && <Text style={styles.outBadge}>ВЫ ВЫБЫЛИ</Text>}
          <TouchableOpacity onPress={handleLeaveRoom}>
            <Text style={styles.leaveLink}>Сменить комнату</Text>
          </TouchableOpacity>
        </View>
      </View>

      {winnerInfo && (
        <View style={[styles.winnerCard, styles.sketchyBorder]}>
          <Text style={styles.winnerTitle}>🎉 Победа!</Text>
          <Text style={styles.winnerText}>Победитель: {winnerInfo.user_name}</Text>
          <Text style={styles.winnerText}>Слово: {winnerInfo.word}</Text>
          <Text style={styles.winnerText}>Очки: {winnerInfo.points}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 15 }}>
            <TouchableOpacity style={[styles.newGameButton, styles.sketchyBorder]} onPress={handleNewGame}>
              <Text style={styles.buttonText}>🔄 Новая игра</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.leaveButton, styles.sketchyBorder]} onPress={handleLeaveRoom}>
              <Text style={[styles.buttonText, { color: '#fff' }]}>🚪 В меню</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {isOut && !winnerInfo && (
        <View style={[styles.outCard, styles.sketchyBorder]}>
          <Text style={styles.winnerText}>Вы потратили все попытки!</Text>
          <Text style={styles.subtitle}>Можете дождаться конца игры или выбрать другую комнату.</Text>
          <TouchableOpacity style={[styles.leaveButton, styles.sketchyBorder, { marginTop: 15 }]} onPress={handleLeaveRoom}>
            <Text style={[styles.buttonText, { color: '#fff' }]}>🚪 Сменить комнату</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={[styles.mainCard, styles.sketchyBorder]}>
        <GameField state={gameState} lastResult={lastResult} />
        <Keyboard
          onGuess={(letter) => {
            if (ws.current && ws.current.readyState === WebSocket.OPEN && !isOut) {
              ws.current.send(JSON.stringify({
                action: 'guess_letter',
                letter,
                user_name: user.username
              }));
            }
          }}
          lastResult={lastResult}
          gameState={gameState}
          disabled={isOut || (gameState && gameState.is_finished)}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    padding: 30,
    alignItems: 'center',
    width: '90%',
    maxWidth: 460,
    alignSelf: 'center',
    marginTop: 50,
  },
  paper: {
    shadowColor: '#000',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 0.1,
    elevation: 5,
  },
  sketchyBorder: {
    borderWidth: 3,
    borderColor: '#2b2b2b',
  },
  title: {
    fontFamily: 'Gochi Hand',
    fontSize: 48,
    color: '#2b2b2b',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 15,
    textAlign: 'center',
    fontFamily: 'Caveat',
  },
  input: {
    width: '100%',
    height: 50,
    paddingHorizontal: 15,
    fontSize: 20,
    marginBottom: 15,
    fontFamily: 'Caveat',
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#ffde59',
    paddingVertical: 12,
    paddingHorizontal: 30,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2b2b2b',
    fontFamily: 'Caveat',
  },
  toggleText: {
    marginTop: 15,
    color: '#4facfe',
    fontSize: 18,
    fontFamily: 'Caveat',
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 16,
    marginBottom: 10,
    fontFamily: 'Caveat',
  },
  leaveLink: {
    color: '#4facfe',
    fontSize: 18,
    textDecorationLine: 'underline',
    fontFamily: 'Caveat',
  },
  gameContainer: {
    padding: 20,
    width: '100%',
    maxWidth: 700,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  userLabel: {
    fontSize: 20,
    color: '#2b2b2b',
    fontWeight: 'bold',
    fontFamily: 'Caveat',
  },
  roomLabel: {
    fontSize: 16,
    color: '#666',
    fontFamily: 'Caveat',
  },
  outBadge: {
    backgroundColor: '#ff6b6b',
    color: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 3,
    fontWeight: 'bold',
    fontSize: 14,
  },
  mainCard: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 20,
    width: '100%',
  },
  winnerCard: {
    backgroundColor: 'rgba(255, 222, 89, 0.2)',
    padding: 20,
    marginBottom: 20,
    width: '100%',
    alignItems: 'center',
  },
  outCard: {
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    padding: 20,
    marginBottom: 20,
    width: '100%',
    alignItems: 'center',
  },
  winnerTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#2b2b2b',
    fontFamily: 'Gochi Hand',
    marginBottom: 10,
  },
  winnerText: {
    fontSize: 20,
    color: '#2b2b2b',
    fontFamily: 'Caveat',
    marginBottom: 5,
  },
  newGameButton: {
    backgroundColor: '#51cf66',
    paddingVertical: 10,
    paddingHorizontal: 25,
  },
  leaveButton: {
    backgroundColor: '#ff6b6b',
    paddingVertical: 10,
    paddingHorizontal: 25,
  },
});

export default App;
