import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';
import { useState, useCallback, useEffect } from 'react'; // <--- Ensure useEffect is imported
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; 
import { getRevisions, getCategories, createCategory, deleteRevision, deleteCategory, Revision, Category } from '@/db';
import ReviewBottomSheet from '@/components/ReviewBottomSheet';
import UpcomingActionSheet from '@/components/UpcomingActionSheet';
// Import the notification function
import { updateDailyReminder } from '@/utils/notification'; 

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets(); 
  
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  const [selectedRevision, setSelectedRevision] = useState<Revision | null>(null);
  const [upcomingSelection, setUpcomingSelection] = useState<Revision | null>(null);
  
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [isCreateCatVisible, setCreateCatVisible] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const loadData = () => {
    setRevisions(getRevisions());
    setCategories(getCategories());
  };

  useFocusEffect(useCallback(() => { loadData(); }, []));

  const handleCreateCategory = () => {
    if (!newCatName.trim()) return;
    createCategory(newCatName);
    setNewCatName('');
    setCreateCatVisible(false);
    loadData();
  };

  const handleDeleteRevision = (id: number) => {
    deleteRevision(id);
    setUpcomingSelection(null); 
    loadData(); 
  };

  const handleLongPressCategory = (cat: Category) => {
    Alert.alert(
        "Delete Category",
        `⚠️ Warning: Deleting "${cat.name}" will ALSO delete all cards inside it.\n\nThis action cannot be undone.`,
        [
            { text: "Cancel", style: "cancel" },
            { 
                text: "Delete Everything", 
                style: "destructive", 
                onPress: () => {
                    deleteCategory(cat.id);
                    if (selectedCatId === cat.id) setSelectedCatId(null);
                    loadData();
                } 
            }
        ]
    );
  };

  // 1. FILTERING FOR UI (Depends on Category)
  const filteredRevisions = selectedCatId 
    ? revisions.filter(r => r.category_id === selectedCatId) 
    : revisions.filter(r => !r.category_id); 

  const now = Date.now();
  const toRevise = filteredRevisions.filter(r => r.next_review <= now);
  const upcoming = filteredRevisions.filter(r => r.next_review > now);

  // 2. FILTERING FOR NOTIFICATIONS (Global Check)
  // We check 'revisions' directly, ignoring the category filter.
  // This ensures the notification isn't cancelled just because you changed tabs.
  const anyTaskDue = revisions.some(r => r.next_review <= now);

  // 3. EFFECT: Schedule/Cancel Daily Reminder based on GLOBAL status
  useEffect(() => {
    updateDailyReminder(anyTaskDue);
  }, [anyTaskDue]); 

  const handleAddPress = () => {
    if (selectedCatId) {
        router.push(`/new-revision?categoryId=${selectedCatId}` as any);
    } else {
        router.push('/new-revision');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 20 }]}>
      
      {/* Header */}
      <View style={styles.header}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
            <Ionicons name="calendar-outline" size={24} color="#339af0" />
            <Text style={styles.logoText}>MindLoop</Text>
        </View>
        <TouchableOpacity onPress={handleAddPress} style={styles.plusBtn}>
            <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Filter Row */}
      <View style={{height: 50, marginBottom: 20}}>
        <ScrollView 
            horizontal={true} 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={{
                paddingRight: 20,
                alignItems: 'center' 
            }}
        >
            <TouchableOpacity 
                style={[styles.filterChip, selectedCatId === null && styles.filterChipActive]}
                onPress={() => setSelectedCatId(null)}
            >
                <Text style={[styles.filterText, selectedCatId === null && styles.filterTextActive]}>General</Text>
            </TouchableOpacity>

            {categories.map((cat) => (
                <TouchableOpacity 
                    key={cat.id} 
                    style={[styles.filterChip, selectedCatId === cat.id && styles.filterChipActive]}
                    onPress={() => setSelectedCatId(cat.id)}
                    onLongPress={() => handleLongPressCategory(cat)}
                    delayLongPress={500}
                >
                    <Text style={[styles.filterText, selectedCatId === cat.id && styles.filterTextActive]}>
                        {cat.name}
                    </Text>
                </TouchableOpacity>
            ))}

            <TouchableOpacity style={styles.createCatChip} onPress={() => setCreateCatVisible(true)}>
                <Ionicons name="add" size={18} color="#bbb" />
            </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{paddingBottom: 80 + insets.bottom}}>
        
        {/* To Revise Section */}
        <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tasks</Text>
            <View style={styles.badge}><Text style={styles.badgeText}>{toRevise.length}</Text></View>
        </View>

        {toRevise.length === 0 ? (
            <View style={styles.emptyState}>
                <Ionicons name="checkmark-done-circle" size={80} color="#2A2A2A" />
                <Text style={{color: '#666', marginTop: 10}}>No Tasks due here.</Text>
            </View>
        ) : (
            toRevise.map(item => (
                <RevisionCard 
                    key={item.id} 
                    item={item} 
                    isDue={true} 
                    onPress={() => setSelectedRevision(item)}
                />
            ))
        )}

        {/* Upcoming Section */}
        <Text style={[styles.sectionTitle, {marginTop: 30}]}>Upcoming Tasks</Text>

        {upcoming.length === 0 ? (
             <View style={styles.emptyState}>
                <Ionicons name="layers-outline" size={60} color="#2A2A2A" />
                <Text style={{color: '#666', marginTop: 10}}>No upcoming Tasks here.</Text>
            </View>
        ) : (
            upcoming.map(item => (
                <RevisionCard 
                    key={item.id} 
                    item={item} 
                    isDue={false} 
                    onPress={() => setUpcomingSelection(item)} 
                />
            ))
        )}
      </ScrollView>

      {/* Modals */}
      {selectedRevision && (
        <ReviewBottomSheet
            isVisible={true}
            onClose={() => setSelectedRevision(null)}
            revision={selectedRevision} 
            onReviewed={() => {
                loadData();
                setSelectedRevision(null);
            }}
        />
      )}

      {upcomingSelection && (
        <UpcomingActionSheet
            isVisible={true}
            onClose={() => {
                setUpcomingSelection(null);
                loadData(); 
            }}
            revision={upcomingSelection}
            onDelete={() => handleDeleteRevision(upcomingSelection.id)}
        />
      )}

      <Modal visible={isCreateCatVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>New Category</Text>
                <TextInput 
                    style={styles.modalInput}
                    placeholder="E.g. Exam, Work"
                    placeholderTextColor="#666"
                    value={newCatName}
                    onChangeText={setNewCatName}
                    autoFocus
                />
                <View style={styles.modalButtons}>
                    <TouchableOpacity onPress={() => setCreateCatVisible(false)}>
                        <Text style={{color: '#bbb', marginRight: 20}}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleCreateCategory}>
                        <Text style={{color: '#339af0', fontWeight: 'bold', fontSize: 16}}>Create</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
      </Modal>
    </View>
  );
}

const RevisionCard = ({ item, isDue, onPress }: { item: Revision, isDue: boolean, onPress: () => void }) => (
    <TouchableOpacity style={styles.card} onPress={onPress}>
        <View style={[styles.iconBox, { backgroundColor: item.color + '20' }]}>
            <Ionicons name={item.icon as any} size={24} color={item.color} />
        </View>
        <View style={{flex: 1}}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardTime}>
                {isDue ? "Due now" : `In ${formatDistanceToNow(item.next_review).replace('about ', '')}`}
            </Text>
        </View>
        {isDue && (
            <View style={styles.checkButton}>
                <Ionicons name="checkmark" size={18} color="white" />
            </View>
        )}
    </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  logoText: { color: '#339af0', fontSize: 24, fontWeight: 'bold' },
  plusBtn: { backgroundColor: '#339af0', borderRadius: 20, width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#1E1E1E', marginRight: 8, borderWidth: 1, borderColor: '#333' },
  filterChipActive: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  filterText: { color: '#bbb', fontWeight: '600' },
  filterTextActive: { color: 'white' },
  createCatChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#333', justifyContent: 'center', alignItems: 'center', borderStyle: 'dashed' },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  sectionTitle: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  badge: { backgroundColor: '#339af0', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
  
  emptyState: { alignItems: 'center', marginVertical: 30, opacity: 0.8 },
  card: { backgroundColor: '#1E1E1E', borderRadius: 16, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 10 },
  iconBox: { width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cardTitle: { color: 'white', fontSize: 16, fontWeight: '600' },
  cardTime: { color: '#888', fontSize: 14 },
  checkButton: { width: 30, height: 30, backgroundColor: '#339af0', borderRadius: 15, justifyContent: 'center', alignItems: 'center' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#1E1E1E', width: '85%', padding: 25, borderRadius: 16 },
  modalTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  modalInput: { backgroundColor: '#2A2A2A', color: 'white', padding: 12, borderRadius: 8, marginBottom: 20, fontSize: 16 },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' }
});