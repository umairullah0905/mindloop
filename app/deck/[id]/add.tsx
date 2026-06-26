import { StyleSheet, TextInput, Button, Alert, View } from 'react-native'; // <--- Added View here
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

// Corrected imports to match your folder structure (components/ui/)
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
// import { addCard } from '@/db/index';

export default function AddCardScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  const handleSave = () => {
    if (!front || !back) {
      Alert.alert("Error", "Please fill in both sides of the card.");
      return;
    }

    addCard(Number(id), front, back);
    
    // Clear inputs to allow adding another card quickly
    setFront('');
    setBack('');
    Alert.alert("Success", "Card added! Add another or go back.");
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>New Flashcard</ThemedText>

      <ThemedText type="subtitle" style={styles.label}>Front (Question)</ThemedText>
      <TextInput 
        style={styles.input} 
        placeholder="e.g. What is a variable?" 
        placeholderTextColor="#666"
        multiline
        value={front}
        onChangeText={setFront}
      />

      <ThemedText type="subtitle" style={styles.label}>Back (Answer)</ThemedText>
      <TextInput 
        style={[styles.input, { minHeight: 100 }]} 
        placeholder="e.g. A container for storing data values." 
        placeholderTextColor="#666"
        multiline
        value={back}
        onChangeText={setBack}
      />

      <View style={styles.btnContainer}>
        <Button title="Save Card" onPress={handleSave} />
      </View>
      
      <View style={styles.btnContainer}>
        <Button title="Done" color="#888" onPress={() => router.back()} />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 60 },
  title: { marginBottom: 30, textAlign: 'center' },
  label: { marginBottom: 10, marginTop: 10 },
  input: { 
    backgroundColor: '#2A2A2A', 
    color: 'white', 
    padding: 15, 
    borderRadius: 8, 
    fontSize: 16,
    textAlignVertical: 'top'
  },
  btnContainer: { marginTop: 20 }
});