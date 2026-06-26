import { View, StyleSheet, TouchableOpacity, TextInput, Button } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { scheduleReviewReminder } from '@/utils/notification';

export default function DeckDashboard() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  
  // State for the reminder input
  const [days, setDays] = useState('');

  const handleSchedule = () => {
    const daysNum = parseInt(days);
    if (!daysNum || daysNum <= 0) {
      alert("Please enter a valid number of days");
      return;
    }
    // Convert days to seconds for the notification trigger (Days * 24h * 60m * 60s)
    const seconds = daysNum * 24 * 60 * 60;
    scheduleReviewReminder(`Deck #${id}`, seconds);
    setDays('');
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Deck Options</ThemedText>

      {/* 1. Study Button */}
      <TouchableOpacity 
        style={[styles.btn, { backgroundColor: '#4dabf7' }]}
        onPress={() => router.push(`/study/${id}`)}
      >
        <ThemedText style={styles.btnText}>Start Studying</ThemedText>
      </TouchableOpacity>

      {/* 2. Add Card Button */}
      <TouchableOpacity 
        style={[styles.btn, { backgroundColor: '#51cf66' }]}
        onPress={() => router.push(`/deck/${id}/add` as any)}
      >
        <ThemedText style={styles.btnText}>+ Add New Card</ThemedText>
      </TouchableOpacity>

      <View style={styles.divider} />

      {/* 3. Reminder Section */}
      <ThemedText type="subtitle" style={{marginBottom: 10}}>Set Study Reminder</ThemedText>
      <View style={styles.reminderRow}>
        <TextInput 
          style={styles.input} 
          placeholder="Days (e.g. 1)" 
          placeholderTextColor="#888"
          keyboardType="numeric"
          value={days}
          onChangeText={setDays}
        />
        <Button title="Set Reminder" onPress={handleSchedule} />
      </View>
      <ThemedText style={styles.hint}>
        You will be notified to review this deck in {days || 'X'} days.
      </ThemedText>

      <Button title="Back to Library" onPress={() => router.replace('/(tabs)')} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 60 },
  title: { marginBottom: 30, textAlign: 'center' },
  btn: { padding: 20, borderRadius: 12, alignItems: 'center', marginBottom: 15 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
  divider: { height: 1, backgroundColor: '#333', marginVertical: 30 },
  reminderRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  input: { flex: 1, backgroundColor: '#2A2A2A', color: 'white', padding: 15, borderRadius: 8 },
  hint: { opacity: 0.6, fontSize: 12, marginBottom: 30 }
});