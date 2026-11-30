import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface NoInternetScreenProps {
  onRetry: () => void;
}

export function NoInternetScreen({ onRetry }: NoInternetScreenProps) {
  return (
    <View style={styles.root}>
      <Text style={styles.emoji}>📡</Text>
      <Text style={styles.title}>No Internet Connection</Text>
      <Text style={styles.body}>
        ClipVault requires an internet connection to run.{'\n'}
        Please connect to Wi-Fi or mobile data and try again.
      </Text>
      <Pressable
        onPress={onRetry}
        android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Try Again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1C1B1F',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  emoji: {
    fontSize: 56,
    marginBottom: 8,
  },
  title: {
    color: '#E6E1E5',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  body: {
    color: '#CAC4D0',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  button: {
    marginTop: 8,
    backgroundColor: '#6750A4',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 24,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
