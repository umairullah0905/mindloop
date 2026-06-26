import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, TextInput, Alert, Platform, ToastAndroid } from 'react-native'; // <--- 1. ADD ToastAndroid
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { bumpRevisionDate, Revision, updateRevisionTodoList, deleteRevision, updateRevisionReminderTime, updateRevisionAttachments } from '@/db'; 
import { pickDoc, pickImage, openFile, Attachment } from '@/utils/files';

interface Props {
  isVisible: boolean;
  onClose: () => void;
  revision: Revision;
  onReviewed: () => void;
}

export default function ReviewBottomSheet({ isVisible, onClose, revision, onReviewed }: Props) {
  const insets = useSafeAreaInsets();
  
  const [phase, setPhase] = useState<'study' | 'rate'>('study');
  const [todoList, setTodoList] = useState<any[]>([]);
  const [reminderTime, setReminderTime] = useState(revision.reminder_time || '09:00');
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  // Custom Modal State
  const [isCustomModalVisible, setCustomModalVisible] = useState(false);
  const [customDays, setCustomDays] = useState('');
  
  // Date/Time Picker State
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date'); 
  const [date, setDate] = useState(new Date());

  useEffect(() => {
    if (isVisible) {
      setPhase('study');
      setCustomDays(''); 
      setReminderTime(revision.reminder_time || '09:00'); 
      
      if (revision.todo_list) {
        try {
          setTodoList(JSON.parse(revision.todo_list));
        } catch (e) { setTodoList([]); }
      } else {
        setTodoList([]);
      }

      try {
        const stored = (revision as any).attachments;
        setAttachments(stored ? JSON.parse(stored) : []);
      } catch (e) { setAttachments([]); }
    }
  }, [isVisible, revision]);

  const handleToggleTodo = (id: number) => {
    const updated = todoList.map(item => 
      item.id === id ? { ...item, done: !item.done } : item
    );
    setTodoList(updated);
    updateRevisionTodoList(revision.id, JSON.stringify(updated));
  };

  const handleRate = async (difficulty: 'relearn' | 'hard' | 'good' | 'easy' | number) => {
    await bumpRevisionDate(revision.id, difficulty, revision.title);
    setCustomModalVisible(false);
    onReviewed();
  };

  // 2. UPDATED: HANDLE MARK AS COMPLETED
  const handleMarkAsCompleted = () => {
    Alert.alert(
      "Task Completed",
      "Have you completed this task? It will be removed from your tasks.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Yes, Completed", 
          style: "default", 
          onPress: async () => {
            // Remove from DB
            await deleteRevision(revision.id);
            
            // Show Toast Message
            if (Platform.OS === 'android') {
                ToastAndroid.show('Task Finished & Removed! 🎉', ToastAndroid.SHORT);
            } else {
                Alert.alert("Success", "Task Finished & Removed! 🎉");
            }

            onReviewed();
          } 
        }
      ]
    );
  };

  const saveAttachments = (newFiles: Attachment[]) => {
    setAttachments(newFiles);
    updateRevisionAttachments(revision.id, JSON.stringify(newFiles));
  };

  const handleAttach = async (type: 'camera' | 'image' | 'file') => {
    let result: Attachment | null = null;
    if (type === 'camera') result = await pickImage(true);
    else if (type === 'image') result = await pickImage(false);
    else result = await pickDoc();

    if (result) {
        const updated = [...attachments, result];
        saveAttachments(updated);
    }
  };

  const deleteAttachment = (id: string) => {
    const updated = attachments.filter(a => a.id !== id);
    saveAttachments(updated);
  };

  const submitCustomDays = () => {
    const days = parseInt(customDays);
    if (!isNaN(days) && days > 0) {
      handleRate(days);
    }
  };

  const openCustomDatePicker = () => {
    setPickerMode('date');
    setShowDatePicker(true);
  };

  const openTimePicker = () => {
    setPickerMode('time');
    setShowDatePicker(true);
  };

  const onPickerChange = (event: any, selectedValue?: Date) => {
    setShowDatePicker(false);
    if (selectedValue) {
        if (pickerMode === 'time') {
            const hours = selectedValue.getHours().toString().padStart(2, '0');
            const minutes = selectedValue.getMinutes().toString().padStart(2, '0');
            const newTime = `${hours}:${minutes}`;
            setReminderTime(newTime);
            updateRevisionReminderTime(revision.id, newTime); 
        } else {
            const now = new Date();
            const diffTime = selectedValue.getTime() - now.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays > 0) {
                handleRate(diffDays);
            } else {
                Alert.alert("Invalid Date", "Please pick a future date.");
            }
        }
    }
  };

  return (
    <Modal visible={isVisible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        
        <View style={styles.sheet}>
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.iconBox, { backgroundColor: revision.color }]}>
               <Ionicons name={revision.icon as any} size={24} color="white" />
            </View>
            <Text style={styles.title}>{revision.title}</Text>
            
            {/* 3. UPDATED HEADER BUTTON: Green Checkmark */}
            <TouchableOpacity onPress={handleMarkAsCompleted} style={styles.doneBtn}>
                <Ionicons name="checkmark-done-circle-outline" size={24} color="#51cf66" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {phase === 'study' && (
              <>
                <TouchableOpacity style={styles.reminderRow} onPress={openTimePicker}>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                        <Ionicons name="alarm-outline" size={18} color="#339af0" />
                        <Text style={styles.reminderText}>Reminder: {reminderTime}</Text>
                    </View>
                    <Ionicons name="pencil" size={14} color="#666" />
                </TouchableOpacity>

                <Text style={styles.sectionLabel}>Attachments</Text>
                
                {attachments.length > 0 && (
                    <View style={{ gap: 8, marginBottom: 15 }}>
                        {attachments.map((file) => (
                            <View key={file.id} style={styles.fileItem}>
                                <TouchableOpacity 
                                    style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10}} 
                                    onPress={() => openFile(file.uri)}
                                >
                                    <Ionicons name={file.type === 'image' ? 'image-outline' : 'document-outline'} size={24} color="#339af0" />
                                    <Text style={styles.fileText} numberOfLines={1}>{file.name}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => deleteAttachment(file.id)}>
                                    <Ionicons name="close-circle" size={22} color="#ff6b6b" />
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>
                )}

                <View style={styles.attachRow}>
                    <TouchableOpacity style={styles.attachBtn} onPress={() => handleAttach('camera')}>
                        <Ionicons name="camera" size={18} color="white" />
                        <Text style={styles.attachText}>Cam</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.attachBtn} onPress={() => handleAttach('image')}>
                        <Ionicons name="image" size={18} color="white" />
                        <Text style={styles.attachText}>Img</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.attachBtn} onPress={() => handleAttach('file')}>
                        <Ionicons name="document-attach" size={18} color="white" />
                        <Text style={styles.attachText}>File</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.sectionLabel}>Notes</Text>
                <View style={styles.cardBox}>
                    <Text style={styles.bodyText}>
                        {revision.notes ? revision.notes : "No notes added."}
                    </Text>
                </View>

                {todoList.length > 0 && (
                    <>
                        <Text style={styles.sectionLabel}>Checklist</Text>
                        <View style={styles.cardBox}>
                            {todoList.map((item) => (
                                <TouchableOpacity 
                                    key={item.id} 
                                    style={styles.todoItem} 
                                    onPress={() => handleToggleTodo(item.id)}
                                >
                                    <Ionicons 
                                        name={item.done ? "checkbox" : "square-outline"} 
                                        size={22} 
                                        color={item.done ? "#339af0" : "#666"} 
                                    />
                                    <Text style={[styles.todoText, item.done && styles.todoTextDone]}>
                                        {item.text}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </>
                )}
              </>
            )}

            {phase === 'rate' && (
                <View style={{alignItems: 'center', paddingVertical: 40}}>
                    <Ionicons name="timer-outline" size={60} color="#339af0" />
                    <Text style={styles.rateTitle}>How was it?</Text>
                    <Text style={styles.rateSub}>Schedule your next review based on how well you remembered this.</Text>
                </View>
            )}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: Math.max(20, insets.bottom) }]}>
            {phase === 'study' ? (
                <TouchableOpacity style={styles.mainBtn} onPress={() => setPhase('rate')}>
                    <Text style={styles.mainBtnText}>Mark as Reviewed</Text>
                    <Ionicons name="arrow-forward" size={20} color="white" />
                </TouchableOpacity>
            ) : (
                <View>
                    <View style={styles.grid}>
                        <TouchableOpacity style={[styles.rateBtn, {backgroundColor: '#ff6b6b'}]} onPress={() => handleRate('relearn')}>
                            <Ionicons name="refresh-circle" size={24} color="#121212" />
                            <Text style={styles.rateBtnText}>Again</Text>
                            <Text style={styles.rateTime}>1d</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.rateBtn, {backgroundColor: '#ffa94d'}]} onPress={() => handleRate('hard')}>
                            <Ionicons name="alert-circle" size={24} color="#121212" />
                            <Text style={styles.rateBtnText}>Hard</Text>
                            <Text style={styles.rateTime}>2d</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.rateBtn, {backgroundColor: '#51cf66'}]} onPress={() => handleRate('good')}>
                            <Ionicons name="checkmark-circle" size={24} color="#121212" />
                            <Text style={styles.rateBtnText}>Good</Text>
                            <Text style={styles.rateTime}>4d</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.rateBtn, {backgroundColor: '#339af0'}]} onPress={() => handleRate('easy')}>
                            <Ionicons name="star" size={24} color="#121212" />
                            <Text style={styles.rateBtnText}>Easy</Text>
                            <Text style={styles.rateTime}>7d</Text>
                        </TouchableOpacity>
                    </View>
                    
                    <TouchableOpacity style={styles.customBtn} onPress={() => setCustomModalVisible(true)}>
                        <Text style={styles.customBtnText}>Custom Period...</Text>
                        <Ionicons name="calendar-outline" size={20} color="#888" />
                    </TouchableOpacity>
                </View>
            )}
          </View>
        </View>
      </View>

      <Modal visible={isCustomModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Set Custom Review</Text>
                <Text style={styles.modalSub}>Enter days OR pick a date:</Text>
                
                <View style={styles.inputRow}>
                    <TextInput 
                        style={styles.modalInput}
                        placeholder="e.g. 14"
                        placeholderTextColor="#666"
                        keyboardType="numeric"
                        value={customDays}
                        onChangeText={setCustomDays}
                        autoFocus
                    />
                    
                    <Text style={{color: '#666', marginHorizontal: 10, fontWeight: 'bold'}}>OR</Text>

                    <TouchableOpacity style={styles.calendarBtn} onPress={openCustomDatePicker}>
                        <Ionicons name="calendar" size={24} color="white" />
                    </TouchableOpacity>
                </View>

                {showDatePicker && (
                    <DateTimePicker
                        value={date}
                        mode={pickerMode}
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        minimumDate={pickerMode === 'date' ? new Date() : undefined}
                        onChange={onPickerChange}
                    />
                )}

                <View style={styles.modalButtons}>
                    <TouchableOpacity onPress={() => setCustomModalVisible(false)}>
                        <Text style={{color: '#bbb', marginRight: 20, fontSize: 16}}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={submitCustomDays} disabled={!customDays}>
                        <Text style={{color: customDays ? '#339af0' : '#444', fontWeight: 'bold', fontSize: 16}}>Set Days</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
      </Modal>

      {showDatePicker && !isCustomModalVisible && (
         <DateTimePicker
            value={date}
            mode={pickerMode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onPickerChange}
         />
      )}

    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  backdrop: { ...StyleSheet.absoluteFillObject },
  sheet: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%', minHeight: '50%' },
  handle: { width: 40, height: 4, backgroundColor: '#444', borderRadius: 2, alignSelf: 'center', marginTop: 10 },
  
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#333' },
  iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  title: { color: 'white', fontSize: 20, fontWeight: 'bold', flex: 1 },
  // 4. UPDATED STYLE FOR DONE BUTTON
  doneBtn: { padding: 8, backgroundColor: '#2C2C2E', borderRadius: 8 },

  content: { padding: 20 },
  
  reminderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#252525', padding: 12, borderRadius: 10, marginBottom: 20 },
  reminderText: { color: '#339af0', fontWeight: '600', fontSize: 15 },

  sectionLabel: { color: '#888', marginBottom: 10, fontSize: 14, fontWeight: '600', textTransform: 'uppercase', marginTop: 10 },
  cardBox: { backgroundColor: '#2C2C2E', padding: 15, borderRadius: 12, marginBottom: 20 },
  bodyText: { color: '#ddd', fontSize: 16, lineHeight: 24 },

  todoItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#3A3A3C' },
  todoText: { color: 'white', fontSize: 16, marginLeft: 12 },
  todoTextDone: { color: '#666', textDecorationLine: 'line-through' },

  attachRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  attachBtn: { flex: 1, backgroundColor: '#2C2C2E', padding: 10, borderRadius: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 },
  attachText: { color: 'white', fontWeight: '600', fontSize: 13 },
  fileItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#2C2C2E', padding: 12, borderRadius: 10 },
  fileText: { color: 'white', flex: 1, fontSize: 15 },

  rateTitle: { color: 'white', fontSize: 24, fontWeight: 'bold', marginTop: 20 },
  rateSub: { color: '#888', fontSize: 16, textAlign: 'center', marginTop: 10, paddingHorizontal: 40 },

  footer: { paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: '#333', paddingTop: 20 },
  
  mainBtn: { backgroundColor: '#339af0', padding: 16, borderRadius: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
  mainBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold' },

  grid: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  rateBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rateBtnText: { color: '#121212', fontWeight: 'bold', fontSize: 14, marginTop: 2 },
  rateTime: { color: '#121212', fontSize: 11, opacity: 0.8 },

  customBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 12, backgroundColor: '#2C2C2E', borderRadius: 12, gap: 8 },
  customBtnText: { color: '#888', fontWeight: '600' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#1E1E1E', width: '85%', padding: 25, borderRadius: 16 },
  modalTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 5 },
  modalSub: { color: '#bbb', fontSize: 14, marginBottom: 20 },
  
  inputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 25, justifyContent: 'space-between' },
  modalInput: { flex: 1, backgroundColor: '#2A2A2A', color: 'white', padding: 12, borderRadius: 8, fontSize: 16, textAlign: 'center' },
  calendarBtn: { backgroundColor: '#339af0', padding: 10, borderRadius: 8, marginLeft: 10 },
  
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' }
});