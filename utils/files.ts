import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as IntentLauncher from 'expo-intent-launcher';
import { Alert, Platform } from 'react-native';

// @ts-ignore: Ignore TS error if legacy types aren't fully resolved
import { getContentUriAsync } from 'expo-file-system/legacy'; 

export interface Attachment {
  id: string;
  uri: string;
  name: string;
  type: 'image' | 'file';
}

const saveToPermanentStorage = async (uri: string, name: string): Promise<string> => {
  // 1. FORCE TYPESCRIPT TO IGNORE THE MISSING PROPERTY ERROR
  // 'documentDirectory' exists at runtime, but TS definitions are currently broken in some versions.
  const docDir = (FileSystem as any).documentDirectory;

  if (!docDir) return uri;

  const filename = `${Date.now()}-${name}`;
  const newUri = `${docDir}${filename}`;
  
  try {
    await FileSystem.copyAsync({ from: uri, to: newUri });
    return newUri;
  } catch (error) {
    console.log("Error saving file:", error);
    return uri; 
  }
};

export const pickDoc = async (): Promise<Attachment | null> => {
  try {
    const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    
    if (result.assets && result.assets[0]) {
      const file = result.assets[0];
      const permanentUri = await saveToPermanentStorage(file.uri, file.name);
      
      return {
        id: Date.now().toString(),
        uri: permanentUri,
        name: file.name,
        type: 'file'
      };
    }
    return null;
  } catch (e) {
    return null;
  }
};

export const pickImage = async (useCamera: boolean = false): Promise<Attachment | null> => {
  try {
    let result;
    if (useCamera) {
        await ImagePicker.requestCameraPermissionsAsync();
        result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    } else {
        result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7, mediaTypes: ImagePicker.MediaTypeOptions.Images });
    }

    if (!result.canceled && result.assets[0]) {
      const file = result.assets[0];
      const name = file.uri.split('/').pop() || 'image.jpg';
      const permanentUri = await saveToPermanentStorage(file.uri, name);

      return {
        id: Date.now().toString(),
        uri: permanentUri,
        name: name,
        type: 'image'
      };
    }
    return null;
  } catch (e) {
    return null;
  }
};

export const openFile = async (uri: string) => {
  try {
    if (Platform.OS === 'android') {
      // 2. USE THE LEGACY FUNCTION TO PREVENT CRASH
      const contentUri = await getContentUriAsync(uri);
      
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: contentUri,
        flags: 1, 
      });
    } else {
      await Sharing.shareAsync(uri);
    }
  } catch (e) {
    console.log("Error opening file:", e);
    // Fallback to simple sharing if native intent fails
    try {
        await Sharing.shareAsync(uri);
    } catch (shareError) {
        Alert.alert("Error", "Could not open this file.");
    }
  }
};