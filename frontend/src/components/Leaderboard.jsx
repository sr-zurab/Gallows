import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const Leaderboard = ({ players }) => {
    return (
        <View style={[styles.container, styles.sketchyBorder]}>
            <Text style={styles.title}>🏆 Доска почёта</Text>
            {(!players || players.length === 0) ? (
                <Text style={styles.empty}>Здесь пока пусто...</Text>
            ) : (
                players.map((player, index) => (
                    <View key={index} style={[styles.row, index === 0 && styles.firstRow]}>
                        <Text style={[styles.rank, index === 0 && styles.gold]}>
                            {index === 0 ? '👑' : `${index + 1}.`}
                        </Text>
                        <Text style={[styles.name, index === 0 && styles.gold]}>
                            {player.username}
                        </Text>
                        <Text style={[styles.points, index === 0 && styles.gold]}>
                            {player.total_points} очк.
                        </Text>
                    </View>
                ))
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 20,
        width: '100%',
        padding: 20,
        backgroundColor: '#fff',
    },
    sketchyBorder: {
        borderWidth: 3,
        borderColor: '#2b2b2b',
    },
    title: {
        fontSize: 28,
        color: '#2b2b2b',
        fontWeight: 'bold',
        marginBottom: 15,
        textAlign: 'center',
        fontFamily: 'Gochi Hand',
    },
    row: {
        flexDirection: 'row',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
        borderStyle: 'dashed',
        alignItems: 'center',
    },
    firstRow: {
        backgroundColor: 'rgba(255, 222, 89, 0.15)',
        paddingHorizontal: 8,
    },
    rank: {
        color: '#888',
        width: 35,
        fontSize: 18,
    },
    name: {
        color: '#2b2b2b',
        flex: 1,
        fontSize: 20,
        fontFamily: 'Caveat',
    },
    points: {
        color: '#2b2b2b',
        fontWeight: 'bold',
        fontSize: 20,
        fontFamily: 'Caveat',
    },
    gold: {
        color: '#d4a017',
        fontWeight: 'bold',
    },
    empty: {
        color: '#999',
        textAlign: 'center',
        fontSize: 18,
        fontFamily: 'Caveat',
    }
});

export default Leaderboard;
