import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';

const RoomSelection = ({ user, onJoinRoom, onLogout }) => {
    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchRooms = useCallback(async () => {
        try {
            const response = await fetch('/api/rooms/');
            if (response.ok) {
                const data = await response.json();
                setRooms(data);
            }
        } catch (e) {
            console.warn('Не удалось загрузить комнаты:', e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRooms();
        // Обновляем список комнат каждые 5 секунд
        const interval = setInterval(fetchRooms, 5000);
        return () => clearInterval(interval);
    }, [fetchRooms]);

    return (
        <View style={[styles.container, styles.sketchyBorder, styles.paper]}>
            <View style={styles.header}>
                <Text style={styles.userLabel}>Привет, {user.username}!</Text>
                <TouchableOpacity onPress={onLogout}>
                    <Text style={styles.logoutLink}>Выход</Text>
                </TouchableOpacity>
            </View>

            <Text style={styles.title}>Выберите комнату</Text>

            {loading && rooms.length === 0 ? (
                <ActivityIndicator color="#2b2b2b" size="large" />
            ) : (
                <ScrollView style={styles.roomsList} contentContainerStyle={{ paddingBottom: 20 }}>
                    {rooms.map((room) => {
                        const isPlaying = room.status === 'Идет игра';
                        const isGameOver = room.status === 'Игра окончена';
                        return (
                            <TouchableOpacity
                                key={room.id}
                                style={[
                                    styles.roomCard,
                                    styles.sketchyBorder,
                                    isPlaying && styles.playingRoom,
                                    isGameOver && styles.gameOverRoom
                                ]}
                                onPress={() => onJoinRoom(room.id)}
                            >
                                <Text style={styles.roomName}>{room.name}</Text>
                                <View style={styles.roomInfo}>
                                    <Text style={styles.statusText}>{room.status}</Text>
                                    <Text style={styles.playersText}>Игроков: {room.players}</Text>
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#fff',
        padding: 30,
        alignItems: 'center',
        width: '90%',
        maxWidth: 600,
        alignSelf: 'center',
        marginTop: 50,
        maxHeight: '90vh',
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
    header: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontFamily: 'Gochi Hand',
        fontSize: 42,
        color: '#2b2b2b',
        marginBottom: 20,
    },
    userLabel: {
        fontSize: 22,
        color: '#2b2b2b',
        fontWeight: 'bold',
        fontFamily: 'Caveat',
    },
    logoutLink: {
        color: '#ff6b6b',
        fontSize: 20,
        textDecorationLine: 'underline',
        fontFamily: 'Caveat',
    },
    roomsList: {
        width: '100%',
    },
    roomCard: {
        width: '100%',
        padding: 15,
        marginBottom: 15,
        backgroundColor: '#fff',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    playingRoom: {
        backgroundColor: 'rgba(74, 172, 254, 0.1)',
    },
    gameOverRoom: {
        backgroundColor: 'rgba(255, 107, 107, 0.1)',
    },
    roomName: {
        fontSize: 24,
        fontWeight: 'bold',
        fontFamily: 'Caveat',
        color: '#2b2b2b',
    },
    roomInfo: {
        alignItems: 'flex-end',
    },
    statusText: {
        fontSize: 18,
        fontFamily: 'Caveat',
        color: '#666',
    },
    playersText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#2b2b2b',
    }
});

export default RoomSelection;
