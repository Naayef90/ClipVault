import { NativeModules } from 'react-native';

interface AndroidToastInterface {
  show(message: string): void;
}

interface LaunchActivityInterface {
  openCopyChoice(data: { title: string; content: string; imageUri: string }): void;
  shareSnippet(data: { content: string; imageUri: string }): void;
}

export const AndroidToast: AndroidToastInterface =
  NativeModules.AndroidToast ?? { show: () => {} };

export const LaunchActivity: LaunchActivityInterface =
  NativeModules.LaunchActivity ?? { openCopyChoice: () => {}, shareSnippet: () => {} };
