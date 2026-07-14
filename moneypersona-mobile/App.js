import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

const API_BASE_URL = 'https://moneypersona-backend.onrender.com';

const DATA = {
  clientName: 'Foulen Ben Foulen',
  clientId: 'CLT-2026-001',
  totalTransactions: 247,
  spentAmount: '34K TND',
  savedAmount: '8K TND',
  busiestMonth: 'Août',
  quietestMonth: 'Mars',
  favoriteTime: '12h-14h',
  weekendRate: 62,
  weekdayRate: 38,
  persona: 'The Weekend Warrior',
  personaEmoji: '🎉',
  badge: 'Weekend Legend',
  vibeScore: 87,
  balance: 4000,
  objective: 800,
  lives: 3,
  score: 0,
};

const COLORS = {
  navy: '#071B35',
  navy2: '#0D274A',
  coral: '#F36B4F',
  coralDark: '#D94D36',
  bg: '#F4F7FB',
  card: '#FFFFFF',
  muted: '#6E7B8F',
  line: '#E2E8F0',
  success: '#18A875',
  danger: '#D94646',
  text: '#102033',
};

const TABS = [
  { key: 'home', label: 'Accueil', icon: 'home-outline' },
  { key: 'recap', label: 'Récap', icon: 'stats-chart-outline' },
  { key: 'persona', label: 'Persona', icon: 'sparkles-outline' },
  { key: 'dash', label: 'Mini-jeu', icon: 'game-controller-outline' },
  { key: 'summary', label: 'Résumé', icon: 'document-text-outline' },
];

const GAME_HEIGHT = 390;
const ROAD_WIDTH = 320;
const ROAD_TOP = -118;
const PLAYER_Y = 304;
const PLAYER_WIDTH = 62;
const PLAYER_HEIGHT = 50;
const ROAD_OBJECT_WIDTH = 82;
const ROAD_OBJECT_HEIGHT = 46;
const LANE_X = [31, 119, 207];
const LANE_OFFSETS = [LANE_X[0] - LANE_X[1], 0, LANE_X[2] - LANE_X[1]];
const MONEY_ROAD_OBJECTS = [
  { id: 'save', label: 'Épargne', value: '+10', icon: 'leaf-outline', type: 'good', score: 10, balance: 20, speed: 3.6 },
  { id: 'cashback', label: 'Cashback', value: '+50 TND', icon: 'cash-outline', type: 'gold', score: 15, balance: 50, speed: 3.2 },
  { id: 'bonus', label: 'Bonus', value: '+20', icon: 'star-outline', type: 'bonus', score: 20, balance: 0, speed: 3.4 },
  { id: 'fees', label: 'Frais', value: '-40 TND', icon: 'receipt-outline', type: 'bad', score: -5, balance: -40, speed: 4.1 },
  { id: 'impulse', label: 'Achat impulsif', value: '-80 TND', icon: 'bag-handle-outline', type: 'bad', score: 0, balance: -80, speed: 3.8 },
  { id: 'credit', label: 'Crédit', value: '-1 vie', icon: 'card-outline', type: 'bad', score: 0, balance: 0, lives: -1, speed: 4.4 },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getNarrative(wrappedData) {
  return wrappedData?.narrative || null;
}

function getNarrativeCards(wrappedData) {
  const cards = getNarrative(wrappedData)?.cards;
  return Array.isArray(cards) ? cards : [];
}

function findNarrativeCard(wrappedData, matcher) {
  return getNarrativeCards(wrappedData).find(matcher);
}

function cleanBackendText(text) {
  if (!text) return '';
  return String(text).replace(/\$/g, 'TND ');
}

function formatBackendStat(value, unit) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'number') return String(value);
  const normalizedUnit = String(unit || '').toLowerCase();
  if ((normalizedUnit.includes('rate') || normalizedUnit.includes('percentage')) && value <= 1) {
    return `${Math.round(value * 100)}%`;
  }
  if (normalizedUnit.includes('spend') || normalizedUnit.includes('transaction amount')) {
    return `${value.toLocaleString()} TND`;
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function getCardDisplayValue(card) {
  const stat = formatBackendStat(card?.stat_value, card?.stat_unit);
  if (stat) return stat;
  const text = cleanBackendText(card?.text);
  if (!text) return 'Donnée reçue';
  return text.length > 34 ? `${text.slice(0, 34)}...` : text;
}

function getOrderedNarrativeCards(wrappedData) {
  const cards = getNarrativeCards(wrappedData);
  const order = wrappedData?.visual_spec?.card_order;
  if (!Array.isArray(order) || !order.length) return cards;
  return [...cards].sort((a, b) => {
    const aIndex = order.indexOf(a.id);
    const bIndex = order.indexOf(b.id);
    return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
  });
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [showWrapped, setShowWrapped] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [wrappedData, setWrappedData] = useState(null);

  const handleLogin = (data) => {
    setWrappedData(data);
    setLoggedIn(true);
    setShowWrapped(true);
  };

  const goTo = (tab) => setActiveTab(tab);

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="light" />
      <StatusBar barStyle="light-content" backgroundColor={COLORS.navy} />
      {!loggedIn ? (
        <LoginScreen onLogin={handleLogin} />
      ) : (
        <View style={styles.appShell}>
          <View style={styles.content}>
            <AnimatedScreen screenKey={activeTab}>
              {activeTab === 'home' && <HomeScreen goTo={goTo} wrappedData={wrappedData} />}
              {activeTab === 'recap' && <RecapScreen goTo={goTo} wrappedData={wrappedData} />}
              {activeTab === 'persona' && <PersonaScreen goTo={goTo} wrappedData={wrappedData} />}
              {activeTab === 'dash' && <MoneyRoadScreen />}
              {activeTab === 'summary' && <SummaryScreen goTo={goTo} wrappedData={wrappedData} />}
            </AnimatedScreen>
          </View>
          <BottomNav activeTab={activeTab} onChange={setActiveTab} />
          <WrappedPopup
            visible={showWrapped}
            onClose={() => {
              setShowWrapped(false);
              setActiveTab('home');
            }}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

function useEntrance({ delay = 0, distance = 14, scaleFrom = 1, duration = 360 } = {}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(distance)).current;
  const scale = useRef(new Animated.Value(scaleFrom)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, distance, duration, opacity, scale, scaleFrom, translateY]);

  return { opacity, transform: [{ translateY }, { scale }] };
}

function AnimatedScreen({ children, screenKey }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(10);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, screenKey, translateY]);

  return <Animated.View style={[styles.animatedScreen, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

function EntranceView({ children, delay = 0, style, distance, scaleFrom, duration }) {
  const animatedStyle = useEntrance({ delay, distance, scaleFrom, duration });
  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

function LoginScreen({ onLogin }) {
  const [clientId, setClientId] = useState('');
  const [error, setError] = useState('');
  const cardAnim = useEntrance({ delay: 120, distance: 22, duration: 420 });
  const errorOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(errorOpacity, {
      toValue: error ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [error, errorOpacity]);

  const submit = async () => {
    const value = clientId.trim();
    if (!value) {
      setError('Veuillez entrer un identifiant client.');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/client-id`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ client_id: value }),
      });

      const responseText = await response.text();
      let responseData = null;
      try {
        responseData = responseText ? JSON.parse(responseText) : null;
      } catch {
        responseData = responseText;
      }
      console.log('Client ID response:', response.status, responseData);

      const invalidClient =
        response.status === 404 ||
        responseData?.valid === false ||
        responseData?.exists === false ||
        responseData?.error === 'invalid_client';

      if (!response.ok || invalidClient) {
        setError("Cet identifiant client n'existe pas.");
        return;
      }

      setError('');
      onLogin(responseData);
    } catch (requestError) {
      console.log('Client ID request failed:', requestError);
      setError('Impossible de se connecter au serveur.');
    }
  };

  return (
    <View style={styles.login}>
      <EntranceView style={styles.loginBrand} distance={16}>
        <Text style={styles.bankName}>Attijari UP</Text>
        <Text style={styles.loginTitle}>MoneyPersona</Text>
        <Text style={styles.loginSubtitle}>
          Votre expérience bancaire 2026, claire, personnelle et mobile.
        </Text>
      </EntranceView>
      <Animated.View style={[styles.loginCard, cardAnim]}>
        <Text style={styles.inputLabel}>Identifiant client</Text>
        <TextInput
          value={clientId}
          onChangeText={(text) => {
            setClientId(text);
            if (error) setError('');
          }}
          placeholder="CLT-2026-001"
          placeholderTextColor="#98A2B3"
          autoCapitalize="characters"
          style={[styles.input, error ? styles.inputError : null]}
        />
        {error ? (
          <Animated.Text style={[styles.errorText, { opacity: errorOpacity }]}>{error}</Animated.Text>
        ) : null}
        <PrimaryButton label="Continuer" onPress={submit} />
      </Animated.View>
    </View>
  );
}

function WrappedPopup({ visible, onClose }) {
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fade.setValue(0);
      scale.setValue(0.94);
    }
  }, [fade, scale, visible]);

  return (
    <Modal visible={visible} transparent animationType="none">
      <Animated.View style={[styles.modalOverlay, { opacity: fade }]}>
        <Animated.View style={[styles.popupCard, { transform: [{ scale }] }]}>
          <Text style={styles.eyebrow}>Attijari UP présente</Text>
          <Text style={styles.popupTitle}>Votre MoneyPersona 2026 est prêt</Text>
          <Text style={styles.popupSubtitle}>
            Découvrez votre année financière comme un Wrapped bancaire.
          </Text>
          <PrimaryButton label="Découvrir" onPress={onClose} />
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function HomeScreen({ goTo, wrappedData }) {
  const narrative = getNarrative(wrappedData);
  const statCards = getNarrativeCards(wrappedData).filter((card) => card.type === 'stat_reveal').slice(0, 3);
  const homeStats = statCards.length
    ? statCards
    : [
        { title: 'Transactions', stat_value: DATA.totalTransactions, stat_unit: '' },
        { title: 'Dépensé', stat_value: DATA.spentAmount, stat_unit: '' },
        { title: 'Épargné', stat_value: DATA.savedAmount, stat_unit: '' },
      ];

  return (
    <ScreenScroll>
      <EntranceView style={styles.hero} distance={20}>
        <Text style={styles.heroEyebrow}>Attijari UP présente</Text>
        <Text style={styles.heroTitle}>Votre MoneyPersona est prêt</Text>
        <Text style={styles.heroText}>
          {cleanBackendText(narrative?.intro_text) || 'Découvrez votre année financière comme un Wrapped bancaire'}
        </Text>
        <PrimaryButton label="Commencer" onPress={() => goTo('recap')} />
      </EntranceView>
      <View style={styles.statsGrid}>
        {homeStats.map((card, index) => (
          <EntranceView style={styles.statCard} delay={120 + index * 70} key={card.id || card.title}>
            <StatCardContent
              value={formatBackendStat(card.stat_value, card.stat_unit) || card.stat_value}
              label={card.title}
            />
          </EntranceView>
        ))}
      </View>
      <EntranceView style={styles.card} delay={300}>
        <Text style={styles.cardTitle}>Bonjour {DATA.clientName}</Text>
        <Text style={styles.bodyText}>
          {statCards[0]?.text
            ? cleanBackendText(statCards[0].text)
            : 'Votre profil MoneyPersona est basé sur vos habitudes 2026 avec une lecture simple et utile.'}
        </Text>
      </EntranceView>
    </ScreenScroll>
  );
}

function RecapScreen({ goTo, wrappedData }) {
  const backendCards = getNarrativeCards(wrappedData).filter((card) => card.type !== 'persona_card' && card.type !== 'summary_card');
  const cards = backendCards.length
    ? backendCards
    : [
        { title: 'Transactions totales', stat_value: DATA.totalTransactions, stat_unit: '', text: '' },
        { title: 'Mois le plus actif', stat_value: DATA.busiestMonth, stat_unit: '', text: '' },
        { title: 'Moment préféré', stat_value: DATA.favoriteTime, stat_unit: '', text: '' },
        { title: 'Weekend vs semaine', stat_value: DATA.weekendRate / 100, stat_unit: 'percentage', text: '62% de vos dépenses ont lieu le weekend.' },
      ];
  const insight = cards[0];

  return (
    <ScreenScroll>
      <Header title="Vos dépenses en chiffres" subtitle="Votre analyse MoneyPersona générée depuis le backend." />
      <View style={styles.twoCol}>
        {cards.slice(0, 4).map((card, index) => (
          <EntranceView key={card.id || card.title} style={styles.infoCard} delay={index * 80}>
            <InfoCardContent
              label={card.title}
              value={getCardDisplayValue(card)}
            />
          </EntranceView>
        ))}
      </View>
      <EntranceView style={styles.card} delay={330}>
        <Text style={styles.cardTitle}>{insight?.title || 'Insight principal'}</Text>
        <Text style={styles.bodyText}>{cleanBackendText(insight?.text) || 'Vos habitudes financières sont prêtes.'}</Text>
        {typeof insight?.stat_value === 'number' && insight.stat_value >= 0 && insight.stat_value <= 1 ? (
          <>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.round(insight.stat_value * 100)}%` }]} />
            </View>
            <Text style={styles.progressLabel}>{formatBackendStat(insight.stat_value, insight.stat_unit)}</Text>
          </>
        ) : null}
      </EntranceView>
      <PrimaryButton label="Révéler mon Persona" onPress={() => goTo('persona')} />
    </ScreenScroll>
  );
}

function PersonaScreen({ goTo, wrappedData }) {
  const personaCard = findNarrativeCard(wrappedData, (card) => card.type === 'persona_card' || card.id === 'persona_reveal');
  const orderedCards = getOrderedNarrativeCards(wrappedData);
  const visualTheme = wrappedData?.visual_spec?.theme || {};
  const cardsToShow = orderedCards.length ? orderedCards : [personaCard].filter(Boolean);

  return (
    <ScreenScroll>
      <Header title="Résultat de l'analyse" subtitle="Votre comportement bancaire résumé en persona." />
      <EntranceView style={styles.personaCard} scaleFrom={0.96} distance={8} duration={420}>
        <View style={styles.personaThemeRow}>
          <Text style={styles.personaEmoji}>{DATA.personaEmoji}</Text>
          <View style={[styles.themeDot, { backgroundColor: visualTheme.primary_color || COLORS.coral }]} />
          <View style={[styles.themeDot, { backgroundColor: visualTheme.accent_color || COLORS.success }]} />
        </View>
        <Text style={styles.personaTitle}>{personaCard?.title || DATA.persona}</Text>
        <Text style={styles.personaText}>
          {cleanBackendText(personaCard?.text) || "Votre rythme financier s'accélère le weekend, avec des achats sociaux, loisirs et sorties bien identifiés."}
        </Text>
      </EntranceView>
      {cardsToShow.map((card, index) => (
        <NarrativeCard key={card?.id || `${card?.title}-${index}`} card={card} delay={160 + index * 60} theme={visualTheme} />
      ))}
      <PrimaryButton label="Jouer au Money Road" onPress={() => goTo('dash')} />
    </ScreenScroll>
  );
}
function MoneyRoadScreen() {
  const randomLane = () => Math.floor(Math.random() * 3);
  const makeObjects = () =>
    MONEY_ROAD_OBJECTS.map((item, index) => ({
      ...item,
      lane: index % 3,
      y: ROAD_TOP - index * 126,
      hit: false,
    }));

  const [balance, setBalance] = useState(DATA.balance);
  const [score, setScore] = useState(DATA.score);
  const [lives, setLives] = useState(DATA.lives);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('Prêt à jouer');
  const [playerLane, setPlayerLane] = useState(1);
  const [objects, setObjects] = useState(makeObjects);
  const [feedback, setFeedback] = useState('');
  const [roadAlert, setRoadAlert] = useState(false);
  const entrance = useEntrance({ distance: 18, duration: 420 });
  const playerTranslateX = useRef(new Animated.Value(0)).current;
  const playerScale = useRef(new Animated.Value(1)).current;
  const runningRef = useRef(false);
  const laneRef = useRef(1);
  const scoreRef = useRef(DATA.score);
  const balanceRef = useRef(DATA.balance);
  const livesRef = useRef(DATA.lives);

  const stopGame = (message) => {
    runningRef.current = false;
    setRunning(false);
    setStatus(message);
  };

  const flashPlayer = (good) => {
    Animated.sequence([
      Animated.timing(playerScale, {
        toValue: good ? 1.05 : 0.95,
        duration: 80,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(playerScale, {
        toValue: 1,
        duration: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const movePlayer = (direction) => {
    const nextLane = clamp(laneRef.current + direction, 0, 2);
    if (nextLane === laneRef.current) return;
    laneRef.current = nextLane;
    setPlayerLane(nextLane);
    Animated.spring(playerTranslateX, {
      toValue: LANE_OFFSETS[nextLane],
      friction: 7,
      tension: 80,
      useNativeDriver: true,
    }).start();
  };

  const applyObjectEffect = (item) => {
    const nextBalance = balanceRef.current + item.balance;
    const nextScore = clamp(scoreRef.current + item.score, 0, 100);
    const nextLives = clamp(livesRef.current + (item.lives || 0), 0, DATA.lives);
    const good = item.type !== 'bad';

    balanceRef.current = nextBalance;
    scoreRef.current = nextScore;
    livesRef.current = nextLives;
    setBalance(nextBalance);
    setScore(nextScore);
    setLives(nextLives);
    setFeedback(good ? `+${item.score}` : item.label);
    setTimeout(() => setFeedback(''), 650);
    if (!good) {
      setRoadAlert(true);
      setTimeout(() => setRoadAlert(false), 180);
    }
    flashPlayer(good);

    if (nextLives <= 0) stopGame('Fin de partie');
    if (nextScore >= 100) stopGame('Objectif atteint');
  };

  useEffect(() => {
    if (!running) return undefined;
    const loop = setInterval(() => {
      if (!runningRef.current) return;
      setObjects((current) =>
        current.map((item, index) => {
          if (!runningRef.current) return item;
          const nextY = item.y + item.speed;
          const reachesPlayer = nextY + ROAD_OBJECT_HEIGHT >= PLAYER_Y;
          if (reachesPlayer) {
            if (item.lane === laneRef.current) applyObjectEffect(item);
            return {
              ...item,
              lane: randomLane(),
              y: ROAD_TOP - index * 104,
              hit: false,
            };
          }
          if (nextY > GAME_HEIGHT + 20) {
            return {
              ...item,
              lane: randomLane(),
              y: ROAD_TOP - index * 104,
              hit: false,
            };
          }
          return { ...item, y: nextY };
        })
      );
    }, 32);

    return () => clearInterval(loop);
  }, [running]);

  const startGame = () => {
    setStatus('En cours');
    setRunning(true);
    runningRef.current = true;
  };

  const replay = () => {
    runningRef.current = false;
    laneRef.current = 1;
    playerTranslateX.setValue(0);
    scoreRef.current = DATA.score;
    balanceRef.current = DATA.balance;
    livesRef.current = DATA.lives;
    setPlayerLane(1);
    setScore(DATA.score);
    setBalance(DATA.balance);
    setLives(DATA.lives);
    setObjects(makeObjects());
    setFeedback('');
    setRoadAlert(false);
    setStatus('Prêt à jouer');
    setRunning(false);
  };

  return (
    <ScreenScroll>
      <EntranceView style={styles.gameHeader} distance={16}>
        <View style={styles.gameHeaderTop}>
          <View style={styles.gameHeaderIcon}>
            <Ionicons name="map-outline" size={18} color="#FFFFFF" />
          </View>
          <Text style={styles.gameKicker}>Attijari UP mini-game</Text>
        </View>
        <Text style={styles.gameTitle}>MONEY ROAD</Text>
        <Text style={styles.gameSubtitle}>Avancez vers votre objectif d'épargne.</Text>
      </EntranceView>
      <View style={styles.roadStatsGrid}>
        <RoadStatCard icon="wallet-outline" label="Balance" value={`${balance} TND`} />
        <RoadStatCard icon="flag-outline" label="Objectif" value={`${DATA.objective} TND`} />
        <RoadStatCard icon="heart-outline" label="Vies" value={'♥'.repeat(lives) || '0'} danger={lives < 2} />
        <RoadStatCard icon="speedometer-outline" label="Score" value={`${Math.round(score)}/100`} />
      </View>
      <View style={styles.scorePanel}>
        <View style={styles.scoreLine}>
          <Text style={styles.infoLabel}>Progression</Text>
          <Text style={styles.progressLabel}>{Math.round(score)}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${score}%` }]} />
        </View>
      </View>
      <View style={styles.instructionBubble}>
        <Ionicons name="swap-horizontal-outline" size={17} color={COLORS.coral} />
        <Text style={styles.instructionText}>Collectez l'épargne, évitez les pièges.</Text>
      </View>
      <View style={styles.roadStatusBanner}>
        <Text style={styles.roadStatusText}>{status}</Text>
      </View>
      <Animated.View style={[styles.gameArea, styles.roadArea, roadAlert && styles.roadAreaAlert, entrance]}>
        <View style={styles.roadGlowTop} />
        <View style={styles.roadGlowBottom} />
        {feedback ? (
          <View
            style={[
              styles.feedbackPill,
              { left: LANE_X[playerLane] + 2 },
              feedback.includes('+') ? styles.goodFeedback : styles.badFeedback,
            ]}
          >
            <Text style={styles.feedbackText}>{feedback}</Text>
          </View>
        ) : null}
        <View style={[styles.laneLine, { left: ROAD_WIDTH / 3 }]} />
        <View style={[styles.laneLine, { left: (ROAD_WIDTH / 3) * 2 }]} />
        <View style={styles.roadCenterGuide} />
        {objects.map((item) => (
          <View
            key={item.id}
            style={[
              styles.roadObject,
              item.type === 'good' && styles.goodObject,
              item.type === 'gold' && styles.goldObject,
              item.type === 'bonus' && styles.bonusObject,
              item.type === 'bad' && styles.badObject,
              { left: LANE_X[item.lane] - 10, top: item.y },
            ]}
          >
            <View style={styles.roadObjectHeader}>
              <Ionicons
                name={item.icon}
                size={13}
                color={item.type === 'bad' ? COLORS.coral : item.type === 'bonus' ? '#F6C85F' : COLORS.success}
              />
              <Text style={[styles.jumpObjectLabel, item.type === 'bonus' && styles.jumpObjectLabelLight]}>
                {item.label}
              </Text>
            </View>
            <Text
              style={[
                styles.jumpObjectValue,
                item.type === 'bad' ? styles.expenseValue : styles.saveValue,
                item.type === 'bonus' && styles.bonusValue,
              ]}
            >
              {item.value}
            </Text>
          </View>
        ))}
        <Animated.View
          style={[
            styles.roadPlayer,
            {
              transform: [{ translateX: playerTranslateX }, { scale: playerScale }],
            },
          ]}
        >
          <View style={styles.mascotTopLine} />
          <Ionicons name="wallet-outline" size={15} color="#FFFFFF" />
          <Text style={styles.playerText}>UP</Text>
          <Text style={styles.playerLabel}>Wallet</Text>
        </Animated.View>
        <View style={styles.goalZone}>
          <Text style={styles.goalZoneText}>ZONE OBJECTIF</Text>
        </View>
      </Animated.View>
      <View style={styles.roadControls}>
        <RoundControl label="←" onPress={() => movePlayer(-1)} disabled={playerLane === 0} />
        <RoundControl label="→" onPress={() => movePlayer(1)} disabled={playerLane === 2} />
      </View>
      <View style={styles.gameActions}>
        {!running ? <PrimaryButton label="Démarrer" onPress={startGame} /> : null}
        <PrimaryButton label="Rejouer" onPress={replay} />
      </View>
    </ScreenScroll>
  );
}

function SummaryScreen({ goTo, wrappedData }) {
  const summaryCard = findNarrativeCard(wrappedData, (card) => card.type === 'summary_card' || card.id === 'summary');
  const personaCard = findNarrativeCard(wrappedData, (card) => card.type === 'persona_card' || card.id === 'persona_reveal');
  const statCards = getNarrativeCards(wrappedData).filter((card) => card.type === 'stat_reveal');
  const rows = [
    ['Persona', personaCard?.title || 'Weekend Warrior'],
    ['Résumé', summaryCard?.title || DATA.badge],
    ['Cartes', `${getNarrativeCards(wrappedData).length || 6}`],
    ['Objectif', `${DATA.objective} TND`],
  ];

  return (
    <ScreenScroll>
      <Header title="Votre résumé" subtitle={summaryCard?.title || 'MoneyPersona 2026 est complété.'} />
      <View style={styles.card}>
        {rows.map(([label, value], index) => (
          <EntranceView key={label} delay={index * 80}>
            <SummaryRow label={label} value={value} />
          </EntranceView>
        ))}
      </View>
      {statCards.slice(0, 3).map((card, index) => (
        <EntranceView style={styles.card} delay={220 + index * 70} key={card.id || card.title}>
          <Text style={styles.cardTitle}>{card.title}</Text>
          <Text style={styles.bodyText}>{cleanBackendText(card.text)}</Text>
        </EntranceView>
      ))}
      <EntranceView style={styles.heroSmall} delay={260}>
        <Text style={styles.heroText}>
          {cleanBackendText(summaryCard?.text) || "Vous avez découvert votre rythme financier et avancé sur Money Road vers votre objectif d'épargne."}
        </Text>
      </EntranceView>
      <PrimaryButton label="Rejouer l'expérience" onPress={() => goTo('home')} />
    </ScreenScroll>
  );
}

function BottomNav({ activeTab, onChange }) {
  return (
    <View style={styles.bottomNav}>
      {TABS.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <Pressable key={tab.key} style={styles.navItem} onPress={() => onChange(tab.key)}>
            <Ionicons name={tab.icon} size={20} color={active ? COLORS.coral : COLORS.muted} />
            <Text style={[styles.navLabel, active && styles.navLabelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ScreenScroll({ children }) {
  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

function Header({ title, subtitle }) {
  return (
    <EntranceView style={styles.header} distance={12}>
      <Text style={styles.screenTitle}>{title}</Text>
      <Text style={styles.screenSubtitle}>{subtitle}</Text>
    </EntranceView>
  );
}

function PrimaryButton({ label, onPress }) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (value) => {
    Animated.timing(scale, {
      toValue: value,
      duration: 110,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        onPress={onPress}
        onPressIn={() => animateTo(0.98)}
        onPressOut={() => animateTo(1)}
      >
        <Text style={styles.buttonText}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

function RoundControl({ label, onPress, disabled }) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (value) => {
    Animated.timing(scale, {
      toValue: value,
      duration: 100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={[styles.roundControlWrap, { transform: [{ scale }] }]}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => animateTo(0.96)}
        onPressOut={() => animateTo(1)}
        style={[styles.roundControl, disabled && styles.roundControlDisabled]}
      >
        <Text style={styles.roundControlText}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

function StatCardContent({ value, label }) {
  return (
    <>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </>
  );
}

function InfoCard({ label, value, danger }) {
  return (
    <View style={styles.infoCard}>
      <InfoCardContent label={label} value={value} danger={danger} />
    </View>
  );
}

function InfoCardContent({ label, value, danger }) {
  return (
    <>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, danger && styles.dangerText]}>{value}</Text>
    </>
  );
}

function RoadStatCard({ icon, label, value, danger }) {
  return (
    <View style={styles.roadStatCard}>
      <View style={styles.roadStatAccent} />
      <View style={styles.roadStatTop}>
        <Ionicons name={icon} size={16} color={danger ? COLORS.danger : COLORS.coral} />
        <Text style={styles.roadStatLabel}>{label}</Text>
      </View>
      <Text style={[styles.roadStatValue, danger && styles.dangerText]}>{value}</Text>
    </View>
  );
}

function NarrativeCard({ card, delay = 0, theme = {} }) {
  if (!card) return null;
  const isPersona = card.type === 'persona_card';
  const isSummary = card.type === 'summary_card';
  const isTrend = card.type === 'trend_reveal';
  const accentColor = isPersona
    ? theme.primary_color || '#F6C85F'
    : isTrend
      ? theme.accent_color || COLORS.success
      : COLORS.coral;
  const iconName = isPersona ? 'person-circle-outline' : isSummary ? 'document-text-outline' : isTrend ? 'trending-up-outline' : 'stats-chart-outline';

  return (
    <EntranceView
      style={[
        styles.narrativeCard,
        isPersona && styles.narrativePersonaCard,
        isSummary && styles.narrativeSummaryCard,
      ]}
      delay={delay}
      scaleFrom={0.98}
      distance={10}
    >
      <View style={[styles.narrativeAccent, { backgroundColor: accentColor }]} />
      <View style={styles.narrativeHeader}>
        <View style={[styles.narrativeIcon, { backgroundColor: accentColor }]}>
          <Ionicons name={iconName} size={16} color="#FFFFFF" />
        </View>
        <View style={styles.narrativeTitleWrap}>
          <Text style={[styles.narrativeType, isPersona && styles.narrativeTypeLight]}>
            {card.type || 'card'}
          </Text>
          <Text style={[styles.narrativeTitle, isPersona && styles.narrativeTitleLight]}>
            {card.title}
          </Text>
        </View>
      </View>
      <Text style={[styles.narrativeText, isPersona && styles.narrativeTextLight]}>
        {cleanBackendText(card.text)}
      </Text>
      {formatBackendStat(card.stat_value, card.stat_unit) ? (
        <View style={styles.narrativeStatPill}>
          <Text style={styles.narrativeStatText}>
            {formatBackendStat(card.stat_value, card.stat_unit)} {card.stat_unit || ''}
          </Text>
        </View>
      ) : null}
    </EntranceView>
  );
}

function SummaryRow({ label, value }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.navy,
  },
  appShell: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    flex: 1,
  },
  animatedScreen: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 124,
    gap: 14,
  },
  login: {
    flex: 1,
    backgroundColor: COLORS.navy,
    padding: 24,
    justifyContent: 'center',
  },
  loginBrand: {
    marginBottom: 28,
  },
  bankName: {
    color: COLORS.coral,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
  },
  loginTitle: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
  },
  loginSubtitle: {
    color: '#C6D3E1',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 10,
  },
  loginCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  inputLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  input: {
    borderColor: COLORS.line,
    borderWidth: 1,
    borderRadius: 14,
    color: COLORS.text,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 8,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    marginBottom: 10,
  },
  button: {
    backgroundColor: COLORS.coral,
    borderRadius: 15,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
    elevation: 3,
  },
  buttonPressed: {
    backgroundColor: COLORS.coralDark,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(3, 12, 26, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  popupCard: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 24,
    alignItems: 'flex-start',
  },
  eyebrow: {
    color: COLORS.coral,
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  popupTitle: {
    color: COLORS.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  popupSubtitle: {
    color: COLORS.muted,
    fontSize: 15,
    lineHeight: 22,
    marginVertical: 14,
  },
  hero: {
    backgroundColor: COLORS.navy,
    borderRadius: 24,
    padding: 22,
    gap: 8,
    elevation: 6,
  },
  heroSmall: {
    backgroundColor: COLORS.navy2,
    borderRadius: 20,
    padding: 20,
  },
  heroEyebrow: {
    color: COLORS.coral,
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  heroText: {
    color: '#D8E2EE',
    fontSize: 15,
    lineHeight: 23,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    elevation: 2,
  },
  statValue: {
    color: COLORS.navy,
    fontSize: 20,
    fontWeight: '900',
  },
  statLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    elevation: 2,
    shadowColor: '#0B1220',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 8,
  },
  bodyText: {
    color: COLORS.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  header: {
    gap: 6,
  },
  screenTitle: {
    color: COLORS.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  screenSubtitle: {
    color: COLORS.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  twoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 15,
    width: '48%',
    minHeight: 92,
    justifyContent: 'space-between',
    elevation: 2,
  },
  infoLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  infoValue: {
    color: COLORS.navy,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 8,
  },
  dangerText: {
    color: COLORS.danger,
  },
  progressTrack: {
    height: 12,
    borderRadius: 99,
    backgroundColor: '#E7EDF5',
    overflow: 'hidden',
    marginTop: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.coral,
    borderRadius: 99,
  },
  progressLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  personaCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 26,
    padding: 24,
    elevation: 6,
  },
  personaThemeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  personaEmoji: {
    fontSize: 30,
  },
  personaTitle: {
    color: '#FFFFFF',
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '900',
    marginTop: 8,
  },
  personaText: {
    color: '#D8E2EE',
    fontSize: 15,
    lineHeight: 23,
    marginTop: 10,
  },
  gameHeader: {
    backgroundColor: COLORS.navy,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: '#17375F',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  gameHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 12,
  },
  gameHeaderIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: COLORS.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameKicker: {
    color: '#AFC0D5',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  gameTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    marginBottom: 4,
  },
  gameSubtitle: {
    color: '#D8E2EE',
    fontSize: 14,
    lineHeight: 21,
  },
  gameStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  roadStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  roadStatCard: {
    width: '48%',
    minHeight: 78,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#0B1220',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  roadStatAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: COLORS.coral,
  },
  roadStatTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 10,
  },
  roadStatLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '900',
  },
  roadStatValue: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: '900',
  },
  narrativeCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#0B1220',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  narrativePersonaCard: {
    backgroundColor: COLORS.navy,
  },
  narrativeSummaryCard: {
    borderColor: COLORS.line,
    borderWidth: 1,
  },
  narrativeAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  narrativeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  narrativeIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  narrativeTitleWrap: {
    flex: 1,
  },
  narrativeType: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  narrativeTypeLight: {
    color: '#AFC0D5',
  },
  narrativeTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  narrativeTitleLight: {
    color: '#FFFFFF',
  },
  narrativeText: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  narrativeTextLight: {
    color: '#D8E2EE',
  },
  narrativeStatPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF2EF',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    marginTop: 12,
  },
  narrativeStatText: {
    color: COLORS.coral,
    fontSize: 12,
    fontWeight: '900',
  },
  scorePanel: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 13,
    elevation: 3,
    shadowColor: '#0B1220',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  scoreLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  instructionBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF2EF',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  instructionText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  roadStatusBanner: {
    alignSelf: 'center',
    minWidth: 150,
    backgroundColor: COLORS.card,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#0B1220',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  roadStatusText: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '900',
  },
  gameArea: {
    height: GAME_HEIGHT,
    backgroundColor: '#EAF0F7',
    borderColor: '#D8E1EC',
    borderWidth: 1,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  gameStatusPill: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    elevation: 2,
    zIndex: 3,
  },
  gameStatusText: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '900',
  },
  feedbackPill: {
    position: 'absolute',
    top: PLAYER_Y - 38,
    left: LANE_X[1] + 6,
    backgroundColor: COLORS.navy,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    zIndex: 4,
  },
  feedbackText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  groundLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: PLAYER_Y + PLAYER_HEIGHT,
    height: 4,
    borderRadius: 999,
    backgroundColor: COLORS.navy,
    opacity: 0.82,
  },
  roadArea: {
    width: ROAD_WIDTH,
    alignSelf: 'center',
    backgroundColor: '#061A33',
    borderColor: 'rgba(255,255,255,0.05)',
    borderWidth: 0,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  roadAreaAlert: {
    backgroundColor: '#10233B',
  },
  roadGlowTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 74,
    backgroundColor: '#0B2749',
    opacity: 0.35,
  },
  roadGlowBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 96,
    backgroundColor: '#0C2342',
    opacity: 0.45,
  },
  laneLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderLeftWidth: 1,
    borderStyle: 'solid',
    borderLeftColor: '#9FB3CA',
    width: 1,
    backgroundColor: 'transparent',
    opacity: 0.16,
  },
  roadCenterGuide: {
    position: 'absolute',
    left: ROAD_WIDTH / 2 - 18,
    bottom: 20,
    width: 26,
    height: 3,
    borderRadius: 99,
    backgroundColor: '#9FB3CA',
    opacity: 0.24,
  },
  mascot: {
    position: 'absolute',
    left: LANE_X[1],
    top: PLAYER_Y,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    borderRadius: 20,
    backgroundColor: COLORS.navy,
    borderWidth: 2,
    borderColor: '#F6C85F',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 7,
    shadowColor: '#0B1220',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    zIndex: 3,
  },
  roadPlayer: {
    position: 'absolute',
    left: LANE_X[1],
    top: PLAYER_Y,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    borderWidth: 1,
    borderColor: 'rgba(246, 200, 95, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 5 },
    zIndex: 5,
  },
  mascotTopLine: {
    position: 'absolute',
    top: 7,
    left: 10,
    right: 10,
    height: 4,
    borderRadius: 999,
    backgroundColor: COLORS.coral,
  },
  mascotText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 8,
  },
  mascotLabel: {
    color: '#C6D3E1',
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
  },
  playerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    marginTop: 1,
  },
  playerLabel: {
    color: '#C6D3E1',
    fontSize: 8,
    fontWeight: '800',
    marginTop: 2,
  },
  jumpObject: {
    position: 'absolute',
    width: ROAD_OBJECT_WIDTH,
    minHeight: ROAD_OBJECT_HEIGHT,
    borderRadius: 16,
    paddingVertical: 9,
    paddingHorizontal: 10,
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#0B1220',
    shadowOpacity: 0.13,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  roadObject: {
    position: 'absolute',
    width: ROAD_OBJECT_WIDTH,
    minHeight: ROAD_OBJECT_HEIGHT,
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 8,
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
    zIndex: 2,
  },
  roadObjectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  goodObject: {
    backgroundColor: '#EAF9F0',
    borderColor: '#82D9B0',
    borderWidth: 1,
  },
  goldObject: {
    backgroundColor: '#FFF5CF',
    borderColor: '#F6C85F',
    borderWidth: 1,
  },
  bonusObject: {
    backgroundColor: '#0B2442',
    borderColor: '#F6C85F',
    borderWidth: 1,
  },
  badObject: {
    backgroundColor: '#FFF0EC',
    borderColor: '#FFB7AA',
    borderWidth: 1,
  },
  jumpObjectLabel: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '900',
  },
  jumpObjectLabelLight: {
    color: '#FFFFFF',
  },
  jumpObjectValue: {
    fontSize: 12,
    fontWeight: '900',
    marginTop: 3,
  },
  bonusValue: {
    color: '#F6C85F',
  },
  gameItem: {
    position: 'absolute',
    top: 0,
    width: 112,
    borderRadius: 18,
    elevation: 5,
    shadowColor: '#0B1220',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  gameItemPressable: {
    padding: 12,
  },
  saveItem: {
    backgroundColor: '#E7F8F1',
    borderColor: '#A8E8CE',
    borderWidth: 1,
  },
  expenseItem: {
    backgroundColor: '#FFF2EF',
    borderColor: '#FFD0C7',
    borderWidth: 1,
  },
  gameItemLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  gameItemValue: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  saveValue: {
    color: COLORS.success,
  },
  expenseValue: {
    color: COLORS.coral,
  },
  gameActions: {
    gap: 8,
  },
  roadControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 8,
    elevation: 2,
  },
  roundControlWrap: {
    width: '44%',
    height: 48,
  },
  roundControl: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: COLORS.coral,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  roundControlDisabled: {
    backgroundColor: '#D8E1EC',
  },
  roundControlText: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '900',
  },
  goodFeedback: {
    backgroundColor: COLORS.success,
  },
  badFeedback: {
    backgroundColor: COLORS.danger,
  },
  goalZone: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 34,
    borderRadius: 0,
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(2, 10, 24, 0.34)',
  },
  goalZoneText: {
    color: '#9FB3CA',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomColor: COLORS.line,
    borderBottomWidth: 1,
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 14,
    fontWeight: '800',
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
  },
  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: 78,
    backgroundColor: COLORS.card,
    borderTopColor: COLORS.line,
    borderTopWidth: 1,
    flexDirection: 'row',
    paddingTop: 10,
    paddingHorizontal: 4,
    elevation: 14,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  navLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  navLabelActive: {
    color: COLORS.coral,
  },
});
