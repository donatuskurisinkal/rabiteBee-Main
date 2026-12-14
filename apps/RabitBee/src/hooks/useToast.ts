import Toast from 'react-native-toast-message';

export function useToast() {
  return {
    toast: ({
      title,
      description,
      type = 'success', // 'success' | 'error' | 'info'
    }: {
      title: string;
      description?: string;
      type?: 'success' | 'error' | 'info';
    }) => {
      Toast.show({
        type,
        text1: title,
        text2: description,
        position: 'bottom',
      });
    },
  };
}
