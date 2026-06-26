import { useState, useCallback, useMemo } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Modal, FlatList } from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createRevision, getCategories, Category } from '@/db';
// 1. IMPORT FILE UTILS
import { pickDoc, pickImage, openFile, Attachment } from '@/utils/files';

const ICONS = ['book', 'school', 'flask', 'planet', 'briefcase', 'calculator', 'code', 'fitness'];
const PRIORITIES = ['High', 'Medium', 'Low']; 

interface TodoItem {
  id: number;
  text: string;
  done: boolean;
}

export default function NewRevisionScreen() {
  const router = useRouter();
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>();
  const insets = useSafeAreaInsets();
  
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('book');
  
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('High');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [isTimeModalVisible, setTimeModalVisible] = useState(false);

  const [todoList, setTodoList] = useState<TodoItem[]>([]);
  const [todoInput, setTodoInput] = useState('');

  // 2. ATTACHMENT STATE
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<number | null>(
    categoryId ? Number(categoryId) : null
  );
  const [isCatModalVisible, setCatModalVisible] = useState(false);

  useFocusEffect(useCallback(() => {
    setCategories(getCategories());
  }, []));

  const selectedCategoryName = useMemo(() => {
    if (!selectedCatId) return "Select Category (Optional)";
    const cat = categories.find(c => c.id === selectedCatId);
    return cat ? cat.name : "Select Category (Optional)";
  }, [selectedCatId, categories]);

  const handleAddTodo = () => {
    if (!todoInput.trim()) return;
    const newItem: TodoItem = { id: Date.now(), text: todoInput, done: false };
    setTodoList([...todoList, newItem]);
    setTodoInput('');
  };

  const handleDeleteTodo = (id: number) => {
    setTodoList(todoList.filter(item => item.id !== id));
  };

  // 3. ATTACHMENT HANDLERS
  const handleAttach = async (type: 'camera' | 'image' | 'file') => {
    let result: Attachment | null = null;
    if (type === 'camera') result = await pickImage(true);
    else if (type === 'image') result = await pickImage(false);
    else result = await pickDoc();

    if (result) {
        setAttachments([...attachments, result]);
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments(attachments.filter(a => a.id !== id));
  };

  const handleSave = () => {
    if (!topic) return;
    
    createRevision(
        topic, 
        selectedIcon, 
        priority, 
        notes, 
        JSON.stringify(todoList),
        reminderTime,
        JSON.stringify(attachments), // <--- 4. SAVE ATTACHMENTS TO DB
        selectedCatId || undefined
    );
    
    router.back();
  };

  // Generate hours (00-23) and minutes (00-59) for the picker
  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  const minutes = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, '0'));

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={28} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Task</Text>
        <View style={{ width: 28 }} /> 
      </View>

      <ScrollView style={styles.form} contentContainerStyle={{ paddingBottom: 150 }}>
        <Text style={styles.label}>Topic</Text>
        <TextInput
          style={styles.input}
          placeholder="E.g. Chapter 1, Mitochondria"
          placeholderTextColor="#666"
          value={topic}
          onChangeText={setTopic}
        />

        <Text style={styles.label}>Priority</Text>
        <View style={styles.priorityRow}>
            {PRIORITIES.map((p) => {
                const isSelected = priority === p;
                let bgColor = '#2C2C2E';
                let textColor = '#888';

                if (isSelected) {
                    if (p === 'High') { bgColor = '#ff6b6b'; textColor = 'white'; }
                    if (p === 'Medium') { bgColor = '#ffa94d'; textColor = 'white'; }
                    if (p === 'Low') { bgColor = '#51cf66'; textColor = 'white'; }
                }

                return (
                    <TouchableOpacity 
                        key={p} 
                        style={[styles.priorityBtn, { backgroundColor: bgColor }]}
                        onPress={() => setPriority(p as any)}
                    >
                        <Text style={[styles.priorityText, { color: textColor }]}>{p}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>

        <Text style={styles.label}>Category</Text>
        <TouchableOpacity style={styles.selector} onPress={() => setCatModalVisible(true)}>
            <Text style={[styles.selectorText, !selectedCatId && {color: '#666'}]}>
                {selectedCategoryName}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#666" />
        </TouchableOpacity>

        <Text style={styles.label}>Reminder Time</Text>
        <TouchableOpacity style={styles.selector} onPress={() => setTimeModalVisible(true)}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                <Ionicons name="alarm-outline" size={20} color="#339af0" />
                <Text style={styles.selectorText}>{reminderTime}</Text>
            </View>
            <Ionicons name="chevron-down" size={16} color="#666" />
        </TouchableOpacity>

        <Text style={styles.label}>To-Do List</Text>
        <View style={styles.todoContainer}>
            <View style={styles.todoInputRow}>
                <TextInput
                    style={styles.todoInput}
                    placeholder="Add a task..."
                    placeholderTextColor="#666"
                    value={todoInput}
                    onChangeText={setTodoInput}
                />
                <TouchableOpacity style={styles.addTodoBtn} onPress={handleAddTodo}>
                    <Ionicons name="add" size={24} color="white" />
                </TouchableOpacity>
            </View>
            {todoList.map((item) => (
                <View key={item.id} style={styles.todoItem}>
                    <View style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
                        <Ionicons name="square-outline" size={20} color="#666" />
                        <Text style={styles.todoText}>{item.text}</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleDeleteTodo(item.id)}>
                        <Ionicons name="close" size={18} color="#666" />
                    </TouchableOpacity>
                </View>
            ))}
        </View>

        {/* 5. ATTACHMENTS SECTION */}
        <Text style={styles.label}>Attachments</Text>
        <View style={styles.attachRow}>
            <TouchableOpacity style={styles.attachBtn} onPress={() => handleAttach('camera')}>
                <Ionicons name="camera" size={20} color="white" />
                <Text style={styles.attachText}>Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.attachBtn} onPress={() => handleAttach('image')}>
                <Ionicons name="image" size={20} color="white" />
                <Text style={styles.attachText}>Gallery</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.attachBtn} onPress={() => handleAttach('file')}>
                <Ionicons name="document-text" size={20} color="white" />
                <Text style={styles.attachText}>File</Text>
            </TouchableOpacity>
        </View>

        {/* Attachment List */}
        <View style={{ gap: 10, marginTop: 5 }}>
            {attachments.map((file) => (
                <View key={file.id} style={styles.fileItem}>
                    <TouchableOpacity style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10}} onPress={() => openFile(file.uri)}>
                        <Ionicons name={file.type === 'image' ? 'image-outline' : 'document-outline'} size={24} color="#339af0" />
                        <Text style={styles.fileText} numberOfLines={1}>{file.name}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleRemoveAttachment(file.id)}>
                        <Ionicons name="close-circle" size={22} color="#ff6b6b" />
                    </TouchableOpacity>
                </View>
            ))}
        </View>

        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
          placeholder="Write your notes"
          placeholderTextColor="#666"
          multiline
          value={notes}
          onChangeText={setNotes}
        />

        <Text style={styles.label}>Icon</Text>
        <View style={styles.iconGrid}>
          {ICONS.map((icon) => (
            <TouchableOpacity 
              key={icon} 
              style={[styles.iconButton, selectedIcon === icon && styles.selectedBorder]}
              onPress={() => setSelectedIcon(icon)}
            >
              <Ionicons name={icon as any} size={24} color="white" />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { bottom: 20 + insets.bottom }]}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={isCatModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Select Category</Text>
                <TouchableOpacity style={styles.modalItem} onPress={() => {
                    setSelectedCatId(null);
                    setCatModalVisible(false);
                }}>
                     <Text style={[styles.modalItemText, {color: '#ff6b6b'}]}>None</Text>
                </TouchableOpacity>
                <FlatList 
                    data={categories}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={({item}) => (
                        <TouchableOpacity style={styles.modalItem} onPress={() => {
                            setSelectedCatId(item.id);
                            setCatModalVisible(false);
                        }}>
                            <Text style={styles.modalItemText}>{item.name}</Text>
                        </TouchableOpacity>
                    )}
                />
                <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setCatModalVisible(false)}>
                    <Text style={{color: 'white'}}>Close</Text>
                </TouchableOpacity>
            </View>
        </View>
      </Modal>

      <Modal visible={isTimeModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, {height: 400}]}>
                <Text style={styles.modalTitle}>Set Reminder Time</Text>
                <View style={{flexDirection: 'row', justifyContent: 'center', gap: 20, height: 250}}>
                    <View style={{width: 60}}>
                        <Text style={{color: '#888', textAlign: 'center', marginBottom: 10}}>Hour</Text>
                        <FlatList 
                            data={hours}
                            keyExtractor={(item) => item}
                            showsVerticalScrollIndicator={false}
                            renderItem={({item}) => (
                                <TouchableOpacity 
                                    style={[styles.timeItem, reminderTime.split(':')[0] === item && styles.timeItemActive]}
                                    onPress={() => setReminderTime(`${item}:${reminderTime.split(':')[1]}`)}
                                >
                                    <Text style={styles.timeText}>{item}</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                    <Text style={{color: 'white', fontSize: 30, marginTop: 40}}>:</Text>
                    <View style={{width: 60}}>
                        <Text style={{color: '#888', textAlign: 'center', marginBottom: 10}}>Min</Text>
                        <FlatList 
                            data={minutes}
                            keyExtractor={(item) => item}
                            showsVerticalScrollIndicator={false}
                            renderItem={({item}) => (
                                <TouchableOpacity 
                                    style={[styles.timeItem, reminderTime.split(':')[1] === item && styles.timeItemActive]}
                                    onPress={() => setReminderTime(`${reminderTime.split(':')[0]}:${item}`)}
                                >
                                    <Text style={styles.timeText}>{item}</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
                <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setTimeModalVisible(false)}>
                    <Text style={{color: 'white', fontWeight: 'bold'}}>Done</Text>
                </TouchableOpacity>
            </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  headerTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  form: { paddingHorizontal: 20 },
  label: { color: '#bbb', marginBottom: 8, marginTop: 15, fontSize: 14 },
  input: { backgroundColor: '#1E1E1E', color: 'white', padding: 15, borderRadius: 12, fontSize: 16 },
  selector: { backgroundColor: '#1E1E1E', padding: 15, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  selectorText: { color: 'white', fontSize: 16 },
  
  // Priority Styles
  priorityRow: { flexDirection: 'row', gap: 10 },
  priorityBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  priorityText: { fontWeight: 'bold', fontSize: 14 },

  todoContainer: { marginTop: 5 },
  todoInputRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  todoInput: { flex: 1, backgroundColor: '#1E1E1E', color: 'white', padding: 12, borderRadius: 12 },
  addTodoBtn: { backgroundColor: '#339af0', borderRadius: 12, width: 48, justifyContent: 'center', alignItems: 'center' },
  todoItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E1E1E', padding: 12, borderRadius: 10, marginBottom: 8 },
  todoText: { color: '#ddd', marginLeft: 10, fontSize: 15 },

  // Attachment Styles
  attachRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  attachBtn: { flex: 1, backgroundColor: '#2C2C2E', padding: 12, borderRadius: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 },
  attachText: { color: 'white', fontWeight: '600', fontSize: 13 },
  fileItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E1E1E', padding: 12, borderRadius: 10 },
  fileText: { color: 'white', flex: 1, fontSize: 15 },

  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconButton: { width: 50, height: 50, backgroundColor: '#1E1E1E', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  selectedBorder: { borderWidth: 2, borderColor: '#339af0' },
  
  footer: { position: 'absolute', left: 20, right: 20 }, 
  saveBtn: { backgroundColor: '#262626', padding: 18, borderRadius: 12, alignItems: 'center' },
  saveBtnText: { color: '#888', fontSize: 16, fontWeight: 'bold' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#1E1E1E', width: '80%', padding: 20, borderRadius: 16, maxHeight: '80%' },
  modalTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  modalItem: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#333' },
  modalItemText: { color: 'white', fontSize: 16 },
  modalCloseBtn: { marginTop: 20, alignItems: 'center', padding: 15, backgroundColor: '#339af0', borderRadius: 12 },

  timeItem: { padding: 10, alignItems: 'center', marginBottom: 5, borderRadius: 8 },
  timeItemActive: { backgroundColor: '#339af0' },
  timeText: { color: 'white', fontSize: 18, fontWeight: 'bold' }
});