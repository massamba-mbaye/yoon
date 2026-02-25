import { IconSymbol } from '@/components/ui/icon-symbol';
import { auth, db } from '@/config/firebase';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { CreditService } from '@/services/credit/creditService';
import { CreditTransaction, CreditTransactionType } from '@/types/models';
import { doc, onSnapshot } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CreditScreen() {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];

  const [creditBalance, setCreditBalance] = useState(0);
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const userId = auth.currentUser?.uid;

  // Écouter le solde en temps réel
  useEffect(() => {
    if (!userId) return;

    const unsubscribe = onSnapshot(doc(db, 'users', userId), snapshot => {
      if (snapshot.exists()) {
        setCreditBalance(snapshot.data().creditBalance || 0);
      }
    });

    return () => unsubscribe();
  }, [userId]);

  const loadTransactions = useCallback(async () => {
    if (!userId) return;
    setLoadingHistory(true);
    try {
      const history = await CreditService.getTransactionHistory(userId);
      setTransactions(history);
    } catch (error) {
      console.error('Erreur chargement historique:', error);
    } finally {
      setLoadingHistory(false);
    }
  }, [userId]);

  // Charger l'historique
  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const handlePurchase = async () => {
    if (!userId) return;

    const numAmount = parseInt(amount);
    if (!numAmount || numAmount < 100) {
      Alert.alert('Erreur', 'Le montant minimum est de 100 FCFA');
      return;
    }
    if (!phone || phone.replace(/\s/g, '').length < 9) {
      Alert.alert('Erreur', 'Numéro de téléphone invalide');
      return;
    }

    setLoading(true);
    try {
      await CreditService.purchaseCredit(userId, numAmount, phone);
      Alert.alert('Succès', `${numAmount} FCFA ajoutés à votre crédit !`);
      setAmount('');
      loadTransactions();
    } catch (error: any) {
      Alert.alert('Erreur', error.message || 'Échec du paiement');
    } finally {
      setLoading(false);
    }
  };

  const getTransactionIcon = (type: CreditTransactionType) => {
    switch (type) {
      case CreditTransactionType.PURCHASE:
        return 'plus.circle.fill';
      case CreditTransactionType.DEDUCTION:
        return 'minus.circle.fill';
      case CreditTransactionType.REFUND:
        return 'arrow.uturn.left.circle.fill';
      case CreditTransactionType.PENALTY:
        return 'exclamationmark.triangle.fill';
      default:
        return 'circle.fill';
    }
  };

  const getTransactionColor = (type: CreditTransactionType) => {
    switch (type) {
      case CreditTransactionType.PURCHASE:
      case CreditTransactionType.REFUND:
        return Colors.success;
      case CreditTransactionType.DEDUCTION:
        return Colors.primary.main;
      case CreditTransactionType.PENALTY:
        return Colors.error;
      default:
        return Colors.gray[500];
    }
  };

  const quickAmounts = [500, 1000, 2000, 5000];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Solde */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Solde crédit</Text>
        <Text style={styles.balanceAmount}>{creditBalance.toLocaleString('fr-FR')} FCFA</Text>
        <Text style={styles.balanceHint}>Commission de 10% par siège réservé</Text>
      </View>

      {/* Achat rapide */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Acheter du crédit</Text>

        <View style={styles.quickAmounts}>
          {quickAmounts.map(qa => (
            <TouchableOpacity
              key={qa}
              style={[
                styles.quickAmountBtn,
                amount === qa.toString() && styles.quickAmountBtnActive,
              ]}
              onPress={() => setAmount(qa.toString())}
            >
              <Text
                style={[
                  styles.quickAmountText,
                  amount === qa.toString() && styles.quickAmountTextActive,
                ]}
              >
                {qa.toLocaleString('fr-FR')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          placeholder="Montant personnalisé (FCFA)"
          placeholderTextColor={Colors.gray[400]}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          style={[
            styles.input,
            {
              backgroundColor: theme.backgroundSecondary,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
        />

        <TextInput
          placeholder="Numéro Wave (ex: 77 123 45 67)"
          placeholderTextColor={Colors.gray[400]}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          style={[
            styles.input,
            {
              backgroundColor: theme.backgroundSecondary,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
        />

        <TouchableOpacity
          onPress={handlePurchase}
          disabled={loading}
          style={[styles.purchaseBtn, loading && { opacity: 0.6 }]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <IconSymbol name="creditcard.fill" size={20} color="#fff" />
              <Text style={styles.purchaseBtnText}>Acheter via Wave</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Historique */}
      <View style={[styles.section, { flex: 1 }]}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Historique des transactions
        </Text>

        {loadingHistory ? (
          <ActivityIndicator style={{ marginTop: Spacing.lg }} color={Colors.primary.main} />
        ) : transactions.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="clock" size={48} color={Colors.gray[300]} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Aucune transaction
            </Text>
          </View>
        ) : (
          <FlatList
            data={transactions}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={[styles.transactionItem, { borderBottomColor: theme.border }]}>
                <View
                  style={[
                    styles.transactionIcon,
                    { backgroundColor: getTransactionColor(item.type) + '15' },
                  ]}
                >
                  <IconSymbol
                    name={getTransactionIcon(item.type)}
                    size={20}
                    color={getTransactionColor(item.type)}
                  />
                </View>

                <View style={styles.transactionInfo}>
                  <Text style={[styles.transactionReason, { color: theme.text }]}>
                    {item.metadata.reason}
                  </Text>
                  <Text style={[styles.transactionDate, { color: theme.textSecondary }]}>
                    {new Date(item.createdAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.transactionAmount,
                    {
                      color: item.amount > 0 ? Colors.success : Colors.error,
                    },
                  ]}
                >
                  {item.amount > 0 ? '+' : ''}
                  {item.amount.toLocaleString('fr-FR')}
                </Text>
              </View>
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  balanceCard: {
    backgroundColor: Colors.primary.main,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    ...Shadows.lg,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: Typography.sizes.sm,
  },
  balanceAmount: {
    color: '#fff',
    fontSize: Typography.sizes['4xl'],
    fontWeight: Typography.fontWeights.bold,
    marginTop: Spacing.xs,
  },
  balanceHint: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: Typography.sizes.xs,
    marginTop: Spacing.xs,
  },
  section: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
  sectionTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.fontWeights.bold,
    marginBottom: Spacing.md,
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  quickAmountBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.primary.main,
    alignItems: 'center',
  },
  quickAmountBtnActive: {
    backgroundColor: Colors.primary.main,
  },
  quickAmountText: {
    color: Colors.primary.main,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.semibold,
  },
  quickAmountTextActive: {
    color: '#fff',
  },
  input: {
    borderWidth: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    fontSize: Typography.sizes.base,
  },
  purchaseBtn: {
    backgroundColor: Colors.secondary.main,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  purchaseBtnText: {
    color: '#fff',
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyText: {
    marginTop: Spacing.sm,
    fontSize: Typography.sizes.sm,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.md,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionReason: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.fontWeights.medium,
  },
  transactionDate: {
    fontSize: Typography.sizes.xs,
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.bold,
  },
});
