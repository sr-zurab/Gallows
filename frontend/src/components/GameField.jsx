import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// SVG-рисунок виселицы: 6 частей тела
const HangmanSvg = ({ errorsCount }) => {
    const parts = [
        // 1. Голова
        <circle key="head" cx="150" cy="70" r="20" stroke="#2b2b2b" strokeWidth="3" fill="none" />,
        // 2. Тело
        <line key="body" x1="150" y1="90" x2="150" y2="150" stroke="#2b2b2b" strokeWidth="3" />,
        // 3. Левая рука
        <line key="left-arm" x1="150" y1="110" x2="120" y2="140" stroke="#2b2b2b" strokeWidth="3" />,
        // 4. Правая рука
        <line key="right-arm" x1="150" y1="110" x2="180" y2="140" stroke="#2b2b2b" strokeWidth="3" />,
        // 5. Левая нога
        <line key="left-leg" x1="150" y1="150" x2="120" y2="190" stroke="#2b2b2b" strokeWidth="3" />,
        // 6. Правая нога
        <line key="right-leg" x1="150" y1="150" x2="180" y2="190" stroke="#2b2b2b" strokeWidth="3" />,
    ];

    return (
        <svg width="200" height="220" viewBox="0 0 200 220" style={{ margin: '0 auto', display: 'block' }}>
            {/* Виселица — каркас */}
            <line x1="40" y1="210" x2="160" y2="210" stroke="#2b2b2b" strokeWidth="3" />
            <line x1="80" y1="210" x2="80" y2="20" stroke="#2b2b2b" strokeWidth="3" />
            <line x1="80" y1="20" x2="150" y2="20" stroke="#2b2b2b" strokeWidth="3" />
            <line x1="150" y1="20" x2="150" y2="50" stroke="#2b2b2b" strokeWidth="3" />
            {/* Части тела по мере ошибок */}
            {parts.slice(0, errorsCount)}
        </svg>
    );
};

const GameField = ({ state, lastResult }) => {
    if (!state) return <Text style={styles.msg}>Загрузка слов...</Text>;

    const errorsCount = lastResult ? Math.max(0, 6 - (lastResult.attempts_left || 0)) : 0;

    return (
        <View style={styles.container}>
            <HangmanSvg errorsCount={errorsCount} />

            <View style={styles.wordRow}>
                {state.revealed_letters.map((letter, index) => {
                    const isActive = state.current_pos === index;
                    return (
                        <View key={index} style={[
                            styles.letterBox,
                            isActive && styles.activeLetter,
                        ]}>
                            <Text style={[
                                styles.letterText,
                                letter && styles.revealedText,
                            ]}>
                                {letter || '?'}
                            </Text>
                        </View>
                    );
                })}
            </View>

            <View style={styles.infoRow}>
                {lastResult && lastResult.temperature && (
                    <Text style={[
                        styles.statusText,
                        {
                            color: lastResult.temperature === 'warm'
                                ? '#ff6b6b'
                                : lastResult.temperature === 'cold'
                                    ? '#4facfe'
                                    : '#27ae60'
                        }
                    ]}>
                        <Text style={styles.letterPreview}>{lastResult.letter}</Text>
                        {' — '}
                        {lastResult.temperature === 'warm'
                            ? '🔥 Тепло! Нужная буква ДАЛЬШЕ в алфавите'
                            : lastResult.temperature === 'cold'
                                ? '❄️ Холодно! Нужная буква РАНЬШЕ в алфавите'
                                : '✅ В ТОЧКУ!'}
                    </Text>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginVertical: 10,
        alignItems: 'center',
        width: '100%',
    },
    msg: {
        fontSize: 20,
        color: '#2b2b2b',
    },
    wordRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        marginBottom: 15,
        marginTop: 15,
    },
    letterBox: {
        width: 45,
        height: 60,
        borderBottomWidth: 4,
        borderBottomColor: '#2b2b2b',
        margin: 6,
        justifyContent: 'center',
        alignItems: 'center',
    },
    activeLetter: {
        borderBottomColor: '#ffde59',
        backgroundColor: 'rgba(255, 222, 89, 0.2)',
    },
    revealedText: {
        color: '#27ae60',
    },
    letterText: {
        fontSize: 36,
        color: '#2b2b2b',
        fontFamily: 'Caveat',
        fontWeight: 'bold',
    },
    infoRow: {
        minHeight: 40,
        justifyContent: 'center',
        paddingHorizontal: 10,
    },
    statusText: {
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    letterPreview: {
        textDecorationLine: 'underline',
        fontSize: 20,
    }
});

export default GameField;
