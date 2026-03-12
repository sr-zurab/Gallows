import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const Keyboard = ({ onGuess, lastResult, gameState, disabled }) => {
    const [guessHistory, setGuessHistory] = useState({});

    // Обновляем историю при новом результате
    useEffect(() => {
        if (lastResult && lastResult.letter) {
            setGuessHistory(prev => ({
                ...prev,
                [lastResult.letter]: lastResult.temperature
            }));
        }
    }, [lastResult]);

    // Сброс истории при новой игре
    useEffect(() => {
        if (gameState && !gameState.is_finished) {
            const allHidden = gameState.revealed_letters.every(l => l === null);
            if (allHidden) {
                setGuessHistory({});
            }
        }
    }, [gameState]);

    // Все хуки вызваны — теперь можно делать ранний выход
    if (!gameState) return <Text style={styles.loadingText}>Загрузка...</Text>;

    const letters = gameState.alphabet.split('');

    const getKeyColor = (letter) => {
        const temp = guessHistory[letter];
        if (!temp) return '#fff';
        if (temp === 'warm') return '#ff6b6b';
        if (temp === 'cold') return '#4facfe';
        if (temp === 'correct') return '#51cf66';
        return '#fff';
    };

    return (
        <View style={styles.container}>
            <Text style={styles.label}>
                {gameState.is_finished
                    ? '🎉 Слово отгадано!'
                    : `Отгадываем букву №${(gameState.current_pos || 0) + 1}`
                }
            </Text>
            <View style={styles.keysGrid}>
                {letters.map((letter, index) => {
                    const letterNum = index + 1;
                    const bgColor = getKeyColor(letter);

                    return (
                        <TouchableOpacity
                            key={letter}
                            style={[
                                styles.key,
                                styles.sketchyBorder,
                                { backgroundColor: bgColor },
                                disabled && styles.disabledKey
                            ]}
                            onPress={() => !disabled && onGuess(letter)}
                            disabled={disabled}
                        >
                            <Text style={styles.keyText}>{letter}</Text>
                            <View style={styles.numBadge}>
                                <Text style={styles.keyNum}>{letterNum}</Text>
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {lastResult && !disabled && !gameState.is_finished && (
                <Text style={styles.attempts}>
                    Попыток для этой буквы: {lastResult.attempts_left}
                </Text>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
        marginTop: 10,
    },
    loadingText: {
        fontSize: 18,
        color: '#666',
        textAlign: 'center',
        fontFamily: 'Caveat',
    },
    label: {
        color: '#666',
        fontSize: 20,
        marginBottom: 15,
        textAlign: 'center',
        fontFamily: 'Caveat',
        fontWeight: 'bold',
    },
    keysGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sketchyBorder: {
        borderWidth: 3,
        borderColor: '#2b2b2b',
    },
    key: {
        width: 56,
        height: 56,
        margin: 4,
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
        overflow: 'hidden',
    },
    disabledKey: {
        opacity: 0.5,
        backgroundColor: '#eee',
    },
    keyText: {
        fontSize: 22,
        color: '#2b2b2b',
        fontWeight: 'bold',
        fontFamily: 'Caveat',
        zIndex: 2,
    },
    numBadge: {
        position: 'absolute',
        bottom: 1,
        right: 2,
        backgroundColor: 'rgba(43, 43, 43, 0.15)',
        paddingHorizontal: 4,
        paddingVertical: 1,
        borderTopLeftRadius: 5,
        zIndex: 1,
    },
    keyNum: {
        fontSize: 12,
        color: '#2b2b2b',
        fontWeight: 'bold',
    },
    attempts: {
        color: '#2b2b2b',
        fontSize: 20,
        textAlign: 'center',
        marginTop: 15,
        fontWeight: 'bold',
        fontFamily: 'Caveat',
    }
});

export default Keyboard;
