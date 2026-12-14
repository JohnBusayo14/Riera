import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { Landmark, SearchX, WifiOff } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../services/apiClient';
import { EmptyState, Row, Screen, SearchField, SkeletonList, space } from '../components/ui';

export default function BankSelectorScreen({ navigation }) {
  const { ui } = useTheme();
  const insets = useSafeAreaInsets();
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchBanks = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await apiClient.get('/wallet/banks');
      const list = Array.isArray(response.data) ? response.data : [];
      setBanks([...list].sort((a, b) => a.name.localeCompare(b.name)));
    } catch (error) {
      console.error('Failed to fetch banks:', error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBanks(); }, [fetchBanks]);

  const filteredBanks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return banks;
    return banks.filter((bank) => [bank.name, bank.code, bank.slug].some((v) => String(v || '').toLowerCase().includes(query)));
  }, [banks, searchQuery]);

  // Returns to the form that opened this list, keeping what was already typed.
  const handleSelectBank = (bank) => navigation.popTo('LinkBankAccount', { selectedBank: bank }, { merge: true });

  return (
    <Screen
      title="Choose your bank"
      headerContent={<SearchField value={searchQuery} onChangeText={setSearchQuery} placeholder="Search banks" style={{ marginTop: space.md }} />}
      scroll={false}
    >
      {loading ? (
        <View style={{ paddingHorizontal: space.gutter, paddingTop: space.sm }}><SkeletonList count={7} height={58} /></View>
      ) : (
        <FlatList
          data={filteredBanks}
          keyExtractor={(item, index) => `${item.code}-${index}`}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: space.gutter, paddingBottom: insets.bottom + space.xxl }}
          renderItem={({ item, index }) => (
            <View style={{ borderTopWidth: index ? 1 : 0, borderTopColor: ui.line }}>
              <Row icon={Landmark} title={item.name} subtitle={`Code ${item.code}`} onPress={() => handleSelectBank(item)} />
            </View>
          )}
          ListEmptyComponent={failed ? (
            <EmptyState icon={WifiOff} title="We couldn't load the banks" body="Check your connection and try again." action="Try again" onAction={fetchBanks} />
          ) : (
            <EmptyState icon={SearchX} title="No bank found" body="Check the spelling or try a shorter name." />
          )}
        />
      )}
    </Screen>
  );
}
