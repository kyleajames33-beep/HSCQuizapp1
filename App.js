import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Question types: 'mcq', 'truefalse', 'shortanswer'
const questions = [
  {
    id: 'q1',
    type: 'mcq',
    question: 'What is the powerhouse of the cell?',
    options: ['Nucleus', 'Mitochondria', 'Ribosome', 'Chloroplast'],
    correctIndex: 1,
    explanation: 'Mitochondria produce energy for the cell.',
  },
  {
    id: 'q2',
    type: 'truefalse',
    question: 'The chemical formula for water is H2O.',
    correctAnswer: true,
    explanation: 'H2O is indeed the formula for water.',
  },
  {
    id: 'q3',
    type: 'shortanswer',
    question: 'What element has the chemical symbol "O"?',
    correctAnswer: 'oxygen',
    explanation: 'Oxygen\'s chemical symbol is O.',
  },
];

const TIMER_DURATION = 15; // seconds per question

export default function App() {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({}); // store answers by question id
  const [score, setScore] = useState(0);
  const [timer, setTimer] = useState(TIMER_DURATION);
  const [showExplanation, setShowExplanation] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [shortAnswerInput, setShortAnswerInput] = useState('');

  // Load saved state from AsyncStorage on mount
  useEffect(() => {
    async function loadState() {
      try {
        const savedCurrent = await AsyncStorage.getItem('current');
        const savedAnswers = await AsyncStorage.getItem('answers');
        const savedScore = await AsyncStorage.getItem('score');
        if (savedCurrent !== null) setCurrent(Number(savedCurrent));
        if (savedAnswers !== null) setAnswers(JSON.parse(savedAnswers));
        if (savedScore !== null) setScore(Number(savedScore));
      } catch (e) {
        console.error('Failed to load saved state', e);
      }
    }
    loadState();
  }, []);

  // Save state whenever it changes
  useEffect(() => {
    async function saveState() {
      try {
        await AsyncStorage.setItem('current', current.toString());
        await AsyncStorage.setItem('answers', JSON.stringify(answers));
        await AsyncStorage.setItem('score', score.toString());
      } catch (e) {
        console.error('Failed to save state', e);
      }
    }
    saveState();
  }, [current, answers, score]);

  // Timer countdown
  useEffect(() => {
    if (quizCompleted || showExplanation) return; // pause timer when showing explanation or quiz finished

    if (timer === 0) {
      handleSkip();
      return;
    }
    const interval = setInterval(() => {
      setTimer((t) => t - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer, showExplanation, quizCompleted]);

  const question = questions[current];

  function handleSelectOption(index) {
    if (showExplanation) return;

    const isCorrect = question.type === 'mcq' && index === question.correctIndex;

    const newAnswers = { ...answers, [question.id]: { answer: index, correct: isCorrect } };
    setAnswers(newAnswers);
    if (isCorrect) setScore(score + 1);

    setShowExplanation(true);
  }

  function handleTrueFalseAnswer(value) {
    if (showExplanation) return;

    const isCorrect = question.type === 'truefalse' && value === question.correctAnswer;
    const newAnswers = { ...answers, [question.id]: { answer: value, correct: isCorrect } };
    setAnswers(newAnswers);
    if (isCorrect) setScore(score + 1);

    setShowExplanation(true);
  }

  function handleShortAnswerSubmit() {
    if (showExplanation) return;

    const userAnswer = shortAnswerInput.trim().toLowerCase();
    const correctAnswer = question.correctAnswer.toLowerCase();

    const isCorrect = userAnswer === correctAnswer;
    const newAnswers = { ...answers, [question.id]: { answer: userAnswer, correct: isCorrect } };
    setAnswers(newAnswers);
    if (isCorrect) setScore(score + 1);

    setShowExplanation(true);
  }

  function handleNextQuestion() {
    setShortAnswerInput('');
    setTimer(TIMER_DURATION);
    setShowExplanation(false);
    if (current < questions.length - 1) {
      setCurrent(current + 1);
    } else {
      setQuizCompleted(true);
    }
  }

  function handleRestart() {
    setCurrent(0);
    setAnswers({});
    setScore(0);
    setTimer(TIMER_DURATION);
    setShowExplanation(false);
    setQuizCompleted(false);
    setShortAnswerInput('');
    AsyncStorage.clear();
  }

  // Skip question on timeout
  function handleSkip() {
    if (showExplanation) return; // don’t skip if explanation showing
    const newAnswers = { ...answers, [question.id]: { answer: null, correct: false, skipped: true } };
    setAnswers(newAnswers);
    setShowExplanation(true);
  }

  // Review screen after quiz completion
  function ReviewScreen() {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Quiz Review</Text>
        <ScrollView>
          {questions.map((q, i) => {
            const userAnswer = answers[q.id]?.answer;
            const correct = answers[q.id]?.correct;
            const skipped = answers[q.id]?.skipped;
            let userAnswerText = '';

            if (q.type === 'mcq') {
              userAnswerText = userAnswer !== null && userAnswer !== undefined ? q.options[userAnswer] : 'No answer';
            } else if (q.type === 'truefalse') {
              if (userAnswer === true) userAnswerText = 'True';
              else if (userAnswer === false) userAnswerText = 'False';
              else userAnswerText = 'No answer';
            } else if (q.type === 'shortanswer') {
              userAnswerText = userAnswer || 'No answer';
            }

            return (
              <View key={q.id} style={styles.reviewQuestion}>
                <Text style={styles.question}>{i + 1}. {q.question}</Text>
                <Text>Your answer: {skipped ? 'Skipped' : userAnswerText}</Text>
                <Text style={{ color: correct ? 'green' : 'red' }}>
                  {correct ? 'Correct' : 'Incorrect'}
                </Text>
                <Text>Explanation: {q.explanation}</Text>
              </View>
            );
          })}
        </ScrollView>
        <TouchableOpacity style={styles.restartButton} onPress={handleRestart}>
          <Text style={styles.restartButtonText}>Restart Quiz</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (quizCompleted) {
    return <ReviewScreen />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>
        Question {current + 1} / {questions.length}
      </Text>
      <Text style={styles.timer}>Time Left: {timer} sec</Text>

      <Text style={styles.question}>{question.question}</Text>

      {/* Render question based on type */}
      {question.type === 'mcq' && question.options.map((opt, i) => {
        const isSelected = answers[question.id]?.answer === i;
        const correct = question.correctIndex === i;
        let backgroundColor = '#eee';
        if (answers[question.id]) {
          if (isSelected) backgroundColor = correct ? '#a6e3a1' : '#f7a1a1';
          else if (correct) backgroundColor = '#a6e3a1';
        }
        return (
          <TouchableOpacity
            key={i}
            style={[styles.optionButton, { backgroundColor }]}
            disabled={showExplanation}
            onPress={() => handleSelectOption(i)}
          >
            <Text style={styles.optionText}>{opt}</Text>
          </TouchableOpacity>
        );
      })}

      {question.type === 'truefalse' && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginVertical: 20 }}>
          <TouchableOpacity
            style={[styles.optionButton, { backgroundColor: answers[question.id]?.answer === true ? '#a6e3a1' : '#eee' }]}
            disabled={showExplanation}
            onPress={() => handleTrueFalseAnswer(true)}
          >
            <Text style={styles.optionText}>True</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.optionButton, { backgroundColor: answers[question.id]?.answer === false ? '#a6e3a1' : '#eee' }]}
            disabled={showExplanation}
            onPress={() => handleTrueFalseAnswer(false)}
          >
            <Text style={styles.optionText}>False</Text>
          </TouchableOpacity>
        </View>
      )}

      {question.type === 'shortanswer' && (
        <View>
          <TextInput
            style={styles.textInput}
            placeholder="Type your answer"
            value={shortAnswerInput}
            onChangeText={setShortAnswerInput}
            editable={!showExplanation}
            onSubmitEditing={handleShortAnswerSubmit}
            returnKeyType="done"
          />
          <TouchableOpacity
            style={[styles.submitButton, { opacity: shortAnswerInput.trim() === '' ? 0.5 : 1 }]}
            disabled={shortAnswerInput.trim() === '' || showExplanation}
            onPress={handleShortAnswerSubmit}
          >
            <Text style={styles.submitButtonText}>Submit</Text>
          </TouchableOpacity>
        </View>
      )}

      {showExplanation && (
        <View style={styles.explanationBox}>
          <Text style={styles.explanationText}>{question.explanation}</Text>
          <TouchableOpacity style={styles.nextButton} onPress={handleNextQuestion}>
            <Text style={styles.nextButtonText}>
              {current === questions.length - 1 ? 'See Review' : 'Next Question'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.scoreText}>
        Score: {score} / {questions.length}
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: '600', marginBottom: 10, textAlign: 'center' },
  timer: { fontSize: 18, marginBottom: 15, textAlign: 'center' },
  question: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
  optionButton: {
    padding: 15,
    marginVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bbb',
    alignItems: 'center',
  },
  optionText: { fontSize: 18 },
  explanationBox: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#def',
    borderRadius: 8,
  },
  explanationText: { fontSize: 16 },
  nextButton: {
    marginTop: 15,
    backgroundColor: '#2a9d8f',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  scoreText: { marginTop: 30, fontSize: 18, fontWeight: '600', textAlign: 'center' },
  textInput: {
    borderColor: '#bbb',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    fontSize: 18,
    marginVertical: 10,
  },
  submitButton: {
    backgroundColor: '#2a9d8f',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  reviewQuestion: {
    marginBottom: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: '#bbb',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
  },
  restartButton: {
    backgroundColor: '#e76f51',
    paddingVertical: 15,
    borderRadius: 8,
    marginTop: 20,
    alignItems: 'center',
  },
  restartButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
  },
});
