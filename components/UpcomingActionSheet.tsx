import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Alert, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Revision, updateRevisionNotes, updateRevisionTodoList, updateRevisionAttachments } from '@/db'; // Import DB update
import { pickDoc, pickImage, openFile, Attachment } from '@/utils/files'; // Import Utils

interface Props {
    isVisible: boolean;
    onClose: () => void;
    revision: Revision;
    onDelete: () => void;
}

interface TodoItem {
    id: number;
    text: string;
    done: boolean;
}

const UpcomingActionSheet = ({ isVisible, onClose, revision, onDelete }: Props) => {
    // 1. Update Mode State to include 'files'
    const [mode, setMode] = useState<'default' | 'view' | 'edit' | 'todo' | 'files'>('default');
    
    const [notes, setNotes] = useState(revision.notes || '');
    const [todoList, setTodoList] = useState<TodoItem[]>(
        revision.todo_list ? JSON.parse(revision.todo_list) : []
    );
    // 2. Add Attachments State
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [newTodoText, setNewTodoText] = useState('');

    useEffect(() => {
        if (isVisible) {
            setNotes(revision.notes || '');
            setTodoList(revision.todo_list ? JSON.parse(revision.todo_list) : []);
            
            // Load attachments safely
            try {
                // Cast to any in case the Interface hasn't updated in your editor yet
                const stored = (revision as any).attachments;
                setAttachments(stored ? JSON.parse(stored) : []);
            } catch (e) { 
                setAttachments([]); 
            }
            
            setMode('default');
        }
    }, [isVisible, revision]);

    const handleDeletePress = () => {
        Alert.alert(
            "Delete Revision",
            "Are you sure you want to delete this topic?",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => { onDelete(); onClose(); } }
            ]
        );
    };

    const handleSaveNotes = () => {
        updateRevisionNotes(revision.id, notes);
        setMode('view');
    };

    const saveTodos = (newTodos: TodoItem[]) => {
        setTodoList(newTodos);
        updateRevisionTodoList(revision.id, JSON.stringify(newTodos));
    };

    const handleAddTodo = () => {
        if (!newTodoText.trim()) return;
        const newItem: TodoItem = { id: Date.now(), text: newTodoText, done: false };
        const updated = [...todoList, newItem];
        saveTodos(updated);
        setNewTodoText('');
    };

    const toggleTodo = (id: number) => {
        const updated = todoList.map(item => 
            item.id === id ? { ...item, done: !item.done } : item
        );
        saveTodos(updated);
    };

    const deleteTodo = (id: number) => {
        const updated = todoList.filter(item => item.id !== id);
        saveTodos(updated);
    };

    // 3. New Attachment Handlers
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

    return (
        <Modal animationType="fade" transparent={true} visible={isVisible} onRequestClose={onClose}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.overlay}>
                <TouchableOpacity style={styles.overlayClickable} activeOpacity={1} onPress={onClose} />
                
                <View style={[styles.modalContent, (mode === 'todo' || mode === 'files') && { height: '60%' }]}>
                    
                    {/* Close Button */}
                    {mode === 'default' && (
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <Ionicons name="close" size={24} color="#888" />
                        </TouchableOpacity>
                    )}

                    {/* Header */}
                    <View style={styles.header}>
                        <View style={{flexDirection: 'row', alignItems: 'center', gap: 15, paddingRight: 30}}>
                            <View style={[styles.iconBox, { backgroundColor: revision.color }]}>
                                <Ionicons name={revision.icon as any} size={24} color="white" /> 
                            </View>
                            <Text style={styles.title} numberOfLines={1}>
                                {mode === 'todo' ? 'To-Do List' : mode === 'files' ? 'Attachments' : revision.title}
                            </Text>
                        </View>
                    </View>

                    {/* --- MODE: DEFAULT MENU --- */}
                    {mode === 'default' && (
                        <View>
                            <View style={styles.actionRow}>
                                <TouchableOpacity style={styles.menuBtn} onPress={() => setMode('view')}>
                                    <Ionicons name="document-text-outline" size={20} color="black" />
                                    <Text style={styles.menuBtnText}>Notes</Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={[styles.menuBtn, {backgroundColor: '#339af0'}]} onPress={() => setMode('todo')}>
                                    <Ionicons name="checkbox-outline" size={20} color="white" />
                                    <Text style={[styles.menuBtnText, {color: 'white'}]}>To-Do</Text>
                                </TouchableOpacity>
                            </View>
                            
                            {/* 2nd Row for Attachments & Delete */}
                            <View style={[styles.actionRow, {marginTop: 10}]}>
                                <TouchableOpacity style={[styles.menuBtn, {backgroundColor: '#2C2C2E'}]} onPress={() => setMode('files')}>
                                    <Ionicons name="attach" size={20} color="white" />
                                    <Text style={[styles.menuBtnText, {color: 'white'}]}>Files ({attachments.length})</Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={styles.circleBtn} onPress={handleDeletePress}>
                                    <Ionicons name="trash" size={20} color="white" />
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {/* --- MODE: VIEW NOTES --- */}
                    {mode === 'view' && (
                        <View>
                            <View style={styles.notesDisplayBox}>
                                <Text style={styles.notesContent}>
                                    {notes.trim() ? notes : "No notes added yet."}
                                </Text>
                            </View>
                            <View style={styles.buttonRow}>
                                <TouchableOpacity style={styles.secondaryBtn} onPress={() => setMode('default')}>
                                    <Text style={styles.secondaryBtnText}>Back</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.primaryBtn} onPress={() => setMode('edit')}>
                                    <Text style={styles.primaryBtnText}>Edit</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {/* --- MODE: EDIT NOTES --- */}
                    {mode === 'edit' && (
                        <View>
                            <TextInput 
                                style={styles.input}
                                value={notes}
                                onChangeText={setNotes}
                                multiline
                                autoFocus
                                placeholder="Type your notes here..."
                                placeholderTextColor="#666"
                            />
                            <View style={styles.buttonRow}>
                                <TouchableOpacity style={styles.secondaryBtn} onPress={() => {
                                    setNotes(revision.notes || ''); 
                                    setMode('view');
                                }}>
                                    <Text style={styles.secondaryBtnText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.primaryBtn, {backgroundColor: '#339af0'}]} onPress={handleSaveNotes}>
                                    <Text style={styles.primaryBtnText}>Save</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {/* --- MODE: TO-DO LIST --- */}
                    {mode === 'todo' && (
                        <View style={{flex: 1}}>
                            <View style={styles.addTodoRow}>
                                <TextInput 
                                    style={styles.todoInput} 
                                    placeholder="Add task..." 
                                    placeholderTextColor="#666"
                                    value={newTodoText}
                                    onChangeText={setNewTodoText}
                                />
                                <TouchableOpacity style={styles.addTodoBtn} onPress={handleAddTodo}>
                                    <Ionicons name="add" size={24} color="white" />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={styles.todoList}>
                                {todoList.length === 0 ? (
                                    <Text style={{color: '#666', textAlign: 'center', marginTop: 20}}>No tasks yet.</Text>
                                ) : (
                                    todoList.map(item => (
                                        <View key={item.id} style={styles.todoItem}>
                                            <TouchableOpacity onPress={() => toggleTodo(item.id)} style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
                                                <Ionicons 
                                                    name={item.done ? "checkbox" : "square-outline"} 
                                                    size={24} 
                                                    color={item.done ? "#339af0" : "#666"} 
                                                />
                                                <Text style={[styles.todoText, item.done && styles.todoTextDone]}>
                                                    {item.text}
                                                </Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => deleteTodo(item.id)}>
                                                <Ionicons name="close" size={20} color="#666" />
                                            </TouchableOpacity>
                                        </View>
                                    ))
                                )}
                            </ScrollView>

                            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setMode('default')}>
                                <Text style={[styles.secondaryBtnText, {textAlign: 'center', marginTop: 10}]}>Back</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* --- MODE: FILES --- */}
                    {mode === 'files' && (
                        <View style={{flex: 1}}>
                            <View style={styles.attachRow}>
                                <TouchableOpacity style={styles.attachBtn} onPress={() => handleAttach('camera')}>
                                    <Ionicons name="camera" size={20} color="white" />
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.attachBtn} onPress={() => handleAttach('image')}>
                                    <Ionicons name="image" size={20} color="white" />
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.attachBtn} onPress={() => handleAttach('file')}>
                                    <Ionicons name="document-attach" size={20} color="white" />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={styles.todoList}>
                                {attachments.length === 0 ? (
                                    <Text style={{color: '#666', textAlign: 'center', marginTop: 20}}>No files attached.</Text>
                                ) : (
                                    attachments.map(file => (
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
                                    ))
                                )}
                            </ScrollView>

                            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setMode('default')}>
                                <Text style={[styles.secondaryBtnText, {textAlign: 'center', marginTop: 10}]}>Back</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.8)' },
    overlayClickable: { ...StyleSheet.absoluteFillObject },
    modalContent: { width: '90%', backgroundColor: '#1C1C1E', borderRadius: 20, padding: 20 },
    
    closeBtn: { position: 'absolute', top: 15, right: 15, zIndex: 10, padding: 5 },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    title: { color: 'white', fontSize: 18, fontWeight: 'bold', flex: 1, marginRight: 10 },
    
    // Menu Buttons
    actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    menuBtn: { flex: 1, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
    menuBtnText: { color: 'black', fontWeight: 'bold', fontSize: 16 },
    circleBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#2C2C2E', justifyContent: 'center', alignItems: 'center' },

    // Notes Styles
    notesDisplayBox: { backgroundColor: '#2C2C2E', padding: 15, borderRadius: 12, minHeight: 80, marginBottom: 20 },
    notesContent: { color: 'white', fontSize: 16, lineHeight: 22 },
    input: { backgroundColor: '#2C2C2E', color: 'white', padding: 15, borderRadius: 12, minHeight: 100, fontSize: 16, marginBottom: 20, textAlignVertical: 'top' },
    
    // To-Do & File List Styles
    addTodoRow: { flexDirection: 'row', gap: 10, marginBottom: 15 },
    todoInput: { flex: 1, backgroundColor: '#2C2C2E', borderRadius: 10, padding: 12, color: 'white' },
    addTodoBtn: { width: 44, height: 44, backgroundColor: '#339af0', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    todoList: { maxHeight: 250 },
    todoItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#333' },
    todoText: { color: 'white', fontSize: 16, marginLeft: 10 },
    todoTextDone: { color: '#666', textDecorationLine: 'line-through' },

    // Files Styles
    attachRow: { flexDirection: 'row', gap: 10, marginBottom: 15 },
    attachBtn: { flex: 1, backgroundColor: '#2C2C2E', padding: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    fileItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#2C2C2E', padding: 12, borderRadius: 10, marginBottom: 8 },
    fileText: { color: 'white', flex: 1, fontSize: 16 },

    // General Buttons
    buttonRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
    secondaryBtn: { paddingVertical: 10, paddingHorizontal: 20 },
    secondaryBtnText: { color: '#888', fontSize: 16, fontWeight: '600' },
    primaryBtn: { backgroundColor: '#444', paddingVertical: 10, paddingHorizontal: 25, borderRadius: 8 },
    primaryBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' }
});

export default UpcomingActionSheet;