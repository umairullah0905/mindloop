import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getDueCards, updateCardProgress, Card } from '@/db';
import { calculateReview } from '@/utils/sm2';

export default function StudyScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [cards, setCards] = useState<Card[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (id) {
      const due = getDueCards(Number(id));
      setCards(due);
      if (due.length === 0) setFinished(true);
    }
  }, [id]);

  const handleRate = (quality: number) => {
    const card = cards[index];
    const result = calculateReview(quality, card.repetitions, card.interval, card.ease_factor);
    
    updateCardProgress(card.id, result.interval, result.repetitions, result.easeFactor, result.dueDate);

    if (index < cards.length - 1) {
      setIndex(index + 1);
      setFlipped(false);
    } else {
      setFinished(true);
    }
  };

  if (finished) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="title">All Done!</ThemedText>
        <ThemedText style={{marginBottom: 20}}>You have reviewed all cards due for now.</ThemedText>
        <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
          <ThemedText style={{color: 'white'}}>Back to Library</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  const activeCard = cards[index];
  if (!activeCard) return <ThemedView style={styles.center}><ThemedText>Loading...</ThemedText></ThemedView>;

  return (
    <ThemedView style={styles.container}>
      <ThemedText style={styles.counter}>Card {index + 1} of {cards.length}</ThemedText>

      <View style={styles.flashcard}>
        <ThemedText type="subtitle" style={styles.cardText}>{activeCard.front}</ThemedText>
        {flipped && (
          <>
            <View style={styles.divider} />
            <ThemedText type="defaultSemiBold" style={[styles.cardText, {color: '#4dabf7'}]}>{activeCard.back}</ThemedText>
          </>
        )}
      </View>

      {!flipped ? (
        <TouchableOpacity style={styles.revealBtn} onPress={() => setFlipped(true)}>
          <ThemedText style={styles.revealText}>Show Answer</ThemedText>
        </TouchableOpacity>
      ) : (
        <View style={styles.ratings}>
          <RatingButton label="Again" color="#ff6b6b" onPress={() => handleRate(1)} />
          <RatingButton label="Hard" color="#ffa94d" onPress={() => handleRate(3)} />
          <RatingButton label="Good" color="#51cf66" onPress={() => handleRate(4)} />
          <RatingButton label="Easy" color="#339af0" onPress={() => handleRate(5)} />
        </View>
      )}
    </ThemedView>
  );
}

const RatingButton = ({ label, color, onPress }: { label: string, color: string, onPress: () => void }) => (
  <TouchableOpacity style={[styles.rateBtn, { backgroundColor: color }]} onPress={onPress}>
    <ThemedText style={{fontWeight: 'bold', color: '#fff'}}>{label}</ThemedText>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'space-between', paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  counter: { textAlign: 'center', opacity: 0.5, marginTop: 10 },
  flashcard: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  cardText: { textAlign: 'center', fontSize: 24 },
  divider: { height: 1, backgroundColor: '#333', width: '100%', marginVertical: 30 },
  revealBtn: { padding: 20, backgroundColor: '#333', alignItems: 'center', borderRadius: 12 },
  revealText: { fontSize: 18, fontWeight: 'bold', color: 'white' },
  ratings: { flexDirection: 'row', gap: 10 },
  rateBtn: { flex: 1, paddingVertical: 20, borderRadius: 10, alignItems: 'center' },
  btn: { padding: 15, backgroundColor: '#007AFF', borderRadius: 8 }
});