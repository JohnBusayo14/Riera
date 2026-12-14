// AutocompleteInput.jsx
import React, { useState, useEffect, useRef } from 'react';
import { ActivityIndicator, Keyboard, Pressable, View } from 'react-native';
import { MapPin, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { Card, Field, Text, space } from '../../components/ui';

export default function AutocompleteInput({
  label,
  value = "",
  onChangeText,
  placeholder,
  isCountry = false,
  onFocusChange,
  icon = MapPin,
  hint,
  error,
}) {
  const { ui } = useTheme();
  const [searchFailed, setSearchFailed] = useState(false);
  const [query, setQuery] = useState(value || "");
  const [suggestions, setSuggestions] = useState([]);
  const [showList, setShowList] = useState(false);
  const [loading, setLoading] = useState(false);
  const searchTimer = useRef(null);

  useEffect(() => {
    if (value !== query && !showList) setQuery(value || "");
  }, [value]);

  const fetchResults = async (text) => {
    if (!text || text?.length < 3) {
      setSuggestions([]);
      setShowList(false);
      return;
    }
    setLoading(true);
    try {
      const baseUrl = 'https://nominatim.openstreetmap.org/search';
      const params = new URLSearchParams({
        format: 'json', q: text, addressdetails: '1', limit: '6',
        'accept-language': 'en', countrycodes: 'ng'
      });
      if (isCountry) params.delete('countrycodes');

      const response = await fetch(`${baseUrl}?${params.toString()}`, {
        headers: { 'User-Agent': 'RieRa-Logistics' }
      });
      const results = await response.json();

      if (Array.isArray(results)) {
        const formatted = results.map(item => ({
          display: item.display_name,
          name: item.name || item.display_name.split(',')[0],
          sub: item.display_name.split(',').slice(1, 4).map(s => s.trim()).join(', '),
          latitude: Number(item.lat) || null,
          longitude: Number(item.lon) || null,
        }));
        setSuggestions(formatted);
        setShowList(formatted.length > 0);
        setSearchFailed(false);
      }
    } catch (err) {
      console.warn("Address search failed:", err);
      setSearchFailed(true); // Typing the address by hand still works.
    }
    finally { setLoading(false); }
  };

  const handleSelect = (item) => {
    setQuery(item.display);
    onChangeText?.(item.display, item); // item carries the coordinates of the chosen place
    setShowList(false);
    onFocusChange?.(false);
    Keyboard.dismiss();
  };

  const clear = () => { setQuery(''); onChangeText?.(''); setShowList(false); };

  return (
    <View style={{ marginBottom: space.lg }}>
      <Field
        label={label}
        icon={icon}
        error={error}
        hint={searchFailed ? 'Suggestions are unavailable. You can type the full address.' : hint}
        placeholder={placeholder}
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          onChangeText?.(text);
          if (searchTimer.current) clearTimeout(searchTimer.current);
          searchTimer.current = setTimeout(() => fetchResults(text), 400);
        }}
        onFocus={() => { onFocusChange?.(true); if (query.length >= 3) setShowList(true); }}
        onBlur={() => setTimeout(() => { setShowList(false); onFocusChange?.(false); }, 500)}
        right={loading ? <ActivityIndicator color={ui.link} /> : query.length > 0 ? (
          <Pressable onPress={clear} accessibilityRole="button" accessibilityLabel={`Clear ${label || 'address'}`} hitSlop={14}>
            <X size={18} color={ui.inkSoft} />
          </Pressable>
        ) : null}
        style={{ marginBottom: 0 }}
      />
      {showList && suggestions.length > 0 ? (
        <Card style={{ paddingVertical: space.xs, marginTop: space.sm }}>
          {suggestions.map((item, index) => (
            <Pressable
              key={index}
              onPress={() => handleSelect(item)}
              accessibilityRole="button"
              accessibilityLabel={item.display}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                minHeight: 56,
                paddingVertical: space.sm,
                borderTopWidth: index ? 1 : 0,
                borderTopColor: ui.line,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <MapPin size={18} color={ui.link} />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong" numberOfLines={1}>{item.name}</Text>
                {item.sub ? <Text variant="small" color="inkSoft" numberOfLines={1}>{item.sub}</Text> : null}
              </View>
            </Pressable>
          ))}
        </Card>
      ) : null}
    </View>
  );
}
