import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { askAssistant } from '../api';
import { SourceLabel } from '../components/SourceLabel';
import { colors, fonts, radius } from '../theme';
import type { AssistantReply, CategoryContent } from '../types';

type Message = { id: string; role: 'user' | 'assistant'; text: string; source?: string };

export function AssistantTab({
  stage,
  category,
  age,
  content,
}: {
  stage: string;
  category: string;
  age: string;
  content: CategoryContent | null;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    setError(null);
    setBusy(true);
    setInput('');
    setMessages((old) => [...old, { id: `q-${Date.now()}`, role: 'user', text: question }]);
    try {
      const reply: AssistantReply = await askAssistant({ stage, category, age, question });
      setMessages((old) => [
        ...old,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply.answer || 'مفيش رد واضح، جرب تسأل بطريقة تانية.',
          source: reply.source,
        },
      ]);
    } catch {
      setError('مش قادر أوصل للمساعد دلوقتي. لو النت قطع، جرّب تاني لما يرجع.');
    } finally {
      setBusy(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }

  const suggestions = content?.suggestions ?? [];

  return (
    <KeyboardAvoidingView
      style={styles.wrap}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      <ScrollView ref={listRef} contentContainerStyle={styles.list}>
        {messages.length === 0 ? (
          <Text style={styles.hint}>
            اسأل عن أي موقف في «{category}»، وهنرجعلك بخطة عملية قصيرة.
          </Text>
        ) : null}

        {messages.map((m) => (
          <View
            key={m.id}
            style={[styles.bubble, m.role === 'user' ? styles.bubbleUser : styles.bubbleBot]}
          >
            <Text style={[styles.text, m.role === 'user' && styles.textUser]}>{m.text}</Text>
            {m.role === 'assistant' ? <SourceLabel source={m.source} /> : null}
          </View>
        ))}

        {busy ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {messages.length === 0 && suggestions.length ? (
          <View style={styles.suggestions}>
            {suggestions.slice(0, 4).map((s) => (
              <Pressable key={s} onPress={() => send(s)} style={styles.chip}>
                <Text style={styles.chipText}>{s}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.form}>
        <Pressable onPress={() => send(input)} style={styles.send} disabled={busy}>
          <Text style={styles.sendText}>ابعت</Text>
        </Pressable>
        <TextInput
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => send(input)}
          placeholder="اكتب سؤالك هنا"
          placeholderTextColor={colors.muted}
          style={styles.input}
          multiline
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  list: { padding: 14, paddingBottom: 20 },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 12,
  },
  bubble: { borderRadius: radius.card, padding: 12, marginBottom: 10, maxWidth: '92%' },
  bubbleUser: { backgroundColor: colors.accent, alignSelf: 'flex-start' },
  bubbleBot: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignSelf: 'flex-end' },
  text: { fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 24, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  textUser: { color: '#FFFFFF' },
  loader: { marginVertical: 10 },
  error: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.danger, textAlign: 'right', writingDirection: 'rtl' },
  suggestions: { marginTop: 6 },
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    alignSelf: 'flex-end',
  },
  chipText: { fontFamily: fonts.regular, fontSize: 13, color: colors.ink, writingDirection: 'rtl' },
  form: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-end',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.ink,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginHorizontal: 8,
  },
  send: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { fontFamily: fonts.semi, fontSize: 14, color: '#FFFFFF' },
});
