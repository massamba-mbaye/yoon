import { IconSymbol } from '@/components/ui/icon-symbol';
import {
  BorderRadius,
  BorderWidth,
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  TouchTargets,
  Typography,
} from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  getPlaceDetails,
  getPlacePredictions,
  LocationData,
  parseLocationData,
  PlacePrediction,
  getCurrentLocation,
  reverseGeocode,
} from '@/services/locationService';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface LocationAutocompleteInputProps {
  label: string;
  placeholder: string;
  value: string;
  onLocationSelect: (location: LocationData) => void;
  iconName?: string;
  iconColor?: string;
  editable?: boolean;
  autoFocus?: boolean;
  showCurrentLocation?: boolean; // Show "Your current location" option for departure
}

export function LocationAutocompleteInput({
  label,
  placeholder,
  value,
  onLocationSelect,
  iconName = 'location.fill',
  iconColor,
  editable = true,
  autoFocus = false,
  showCurrentLocation = false,
}: LocationAutocompleteInputProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const [searchText, setSearchText] = useState(value);
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);

  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Fetch predictions with debounce
  const fetchPredictions = useCallback(async (input: string) => {
    if (input.trim().length < 2) {
      setPredictions([]);
      setShowDropdown(false);
      return;
    }

    setLoading(true);
    const results = await getPlacePredictions(input);
    setPredictions(results);
    setShowDropdown(results.length > 0);
    setLoading(false);
  }, []);

  // Handle text input change with debounce
  const handleTextChange = (text: string) => {
    setSearchText(text);
    setSelectedLocation(null); // Clear selection when user types

    // Show dropdown immediately if field is empty and has "current location" option
    if (text.trim().length === 0 && showCurrentLocation) {
      setShowDropdown(true);
      setPredictions([]);
      return;
    }

    // Clear previous timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Set new timer for debounced API call
    debounceTimer.current = setTimeout(() => {
      void fetchPredictions(text);
    }, 500); // 500ms debounce
  };

  // Handle input focus - show current location option for departure
  const handleFocus = () => {
    if (showCurrentLocation && searchText.trim().length === 0) {
      setShowDropdown(true);
    }
  };

  // Handle prediction selection
  const handlePredictionSelect = async (prediction: PlacePrediction) => {
    setSearchText(prediction.description);
    setShowDropdown(false);
    setLoading(true);

    // Get location details from HERE Maps data
    const details = await getPlaceDetails(prediction.place_id, prediction._rawData);

    if (details) {
      const locationData = parseLocationData(prediction, details);
      setSelectedLocation(locationData);
      onLocationSelect(locationData);
    }

    setLoading(false);
  };

  // Clear selection
  const handleClear = () => {
    setSearchText('');
    setPredictions([]);
    setShowDropdown(false);
    setSelectedLocation(null);
  };

  // Handle "Your current location" selection
  const handleCurrentLocation = async () => {
    setLoading(true);
    setShowDropdown(false);

    try {
      const coords = await getCurrentLocation();

      if (!coords) {
        setLoading(false);
        Alert.alert(
          'Localisation indisponible',
          "Impossible d'obtenir votre position. Veuillez vérifier que:\n\n" +
            '• Les services de localisation sont activés\n' +
            "• Vous avez autorisé l'accès à la localisation\n" +
            "• Vous n'êtes pas en mode Web (utilisez un appareil physique ou émulateur)"
        );
        return;
      }

      const locationData = await reverseGeocode(coords.latitude, coords.longitude);

      if (locationData) {
        setSearchText(locationData.shortName);
        setSelectedLocation(locationData);
        onLocationSelect(locationData);
      } else {
        Alert.alert(
          'Erreur',
          'Impossible de déterminer votre adresse. Veuillez sélectionner manuellement votre position.'
        );
      }
    } catch (error) {
      console.error('Error in handleCurrentLocation:', error);
      Alert.alert(
        'Erreur de localisation',
        'Une erreur est survenue lors de la récupération de votre position. Veuillez réessayer ou sélectionner manuellement votre position.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  // Update search text when value prop changes (for controlled input)
  useEffect(() => {
    if (value && value !== searchText) {
      setSearchText(value);
    }
  }, [value, searchText]);

  return (
    <View style={styles.container}>
      {/* Label */}
      <View style={styles.labelContainer}>
        <IconSymbol name={iconName as any} size={IconSizes.sm} color={iconColor || colors.tint} />
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      </View>

      {/* Input Field */}
      <View style={styles.inputWrapper}>
        <TextInput
          style={[
            styles.input,
            {
              borderColor: showDropdown ? colors.tint : colors.border,
              color: colors.text,
              backgroundColor: colors.background,
            },
          ]}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          value={searchText}
          onChangeText={handleTextChange}
          onFocus={handleFocus}
          editable={editable}
          autoFocus={autoFocus}
          autoCorrect={false}
          autoCapitalize="words"
          returnKeyType="search"
        />

        {/* Loading indicator */}
        {loading && (
          <View style={styles.inputIcon}>
            <ActivityIndicator size="small" color={colors.tint} />
          </View>
        )}

        {/* Clear button - Always show when there's text */}
        {searchText.length > 0 && !loading && (
          <TouchableOpacity
            style={styles.inputIcon}
            onPress={handleClear}
            accessibilityLabel="Effacer"
            accessibilityRole="button"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <IconSymbol
              name="xmark.circle.fill"
              size={IconSizes.md}
              color={selectedLocation ? colors.tint : colors.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Dropdown List - Using FlatList instead of ScrollView for better performance */}
      {showDropdown && (predictions.length > 0 || showCurrentLocation) && (
        <View
          style={[
            styles.dropdown,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              maxHeight: Math.min(300, Dimensions.get('window').height * 0.4),
            },
            Shadows.lg,
          ]}
        >
          <FlatList
            data={predictions}
            keyExtractor={item => item.place_id}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={false}
            ListHeaderComponent={
              showCurrentLocation ? (
                <TouchableOpacity
                  style={[styles.predictionItem, { borderBottomColor: colors.border }]}
                  onPress={() => void handleCurrentLocation()}
                  activeOpacity={0.7}
                  accessibilityLabel="Utiliser ma position actuelle"
                  accessibilityRole="button"
                >
                  <View style={styles.predictionIcon}>
                    <IconSymbol name="location.fill" size={IconSizes.sm} color={colors.tint} />
                  </View>
                  <View style={styles.predictionTextContainer}>
                    <Text
                      style={[styles.predictionMainText, { color: colors.tint, fontWeight: '600' }]}
                    >
                      Ma position actuelle
                    </Text>
                    <Text style={[styles.predictionSecondaryText, { color: colors.textSecondary }]}>
                      Utiliser le GPS
                    </Text>
                  </View>
                </TouchableOpacity>
              ) : null
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.predictionItem, { borderBottomColor: colors.border }]}
                onPress={() => void handlePredictionSelect(item)}
                activeOpacity={0.7}
                accessibilityLabel={`Sélectionner ${item.description}`}
                accessibilityRole="button"
              >
                <View style={styles.predictionIcon}>
                  <IconSymbol
                    name="location.fill"
                    size={IconSizes.sm}
                    color={colors.textSecondary}
                  />
                </View>
                <View style={styles.predictionTextContainer}>
                  <Text
                    style={[styles.predictionMainText, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {item.structured_formatting.main_text}
                  </Text>
                  <Text
                    style={[styles.predictionSecondaryText, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {item.structured_formatting.secondary_text}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={() => <View style={{ height: 1 }} />}
          />
        </View>
      )}

      {/* No results message */}
      {showDropdown && predictions.length === 0 && !loading && searchText.length >= 2 && (
        <View
          style={[
            styles.dropdown,
            styles.noResults,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <IconSymbol
            name="exclamationmark.triangle"
            size={IconSizes.md}
            color={colors.textSecondary}
          />
          <Text style={[styles.noResultsText, { color: colors.textSecondary }]}>
            Aucun résultat trouvé pour &quot;{searchText}&quot;
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
    zIndex: 10, // Ensure container has higher z-index
  },

  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    gap: Spacing.xs,
  },

  label: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
  },

  inputWrapper: {
    position: 'relative',
    zIndex: 1,
  },

  input: {
    borderWidth: BorderWidth.thin,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingRight: Spacing.xl + Spacing.md, // Space for icon
    fontSize: Typography.sizes.base,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.base,
    minHeight: TouchTargets.minimum,
  },

  inputIcon: {
    position: 'absolute',
    right: Spacing.md,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },

  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: Spacing.xs,
    borderRadius: BorderRadius.lg,
    borderWidth: BorderWidth.thin,
    overflow: 'hidden',
    zIndex: 9999, // Very high z-index to appear above everything
    elevation: 12, // Android elevation for proper shadow and stacking
  },

  predictionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    minHeight: TouchTargets.minimum,
    borderBottomWidth: BorderWidth.thin,
  },

  predictionIcon: {
    marginRight: Spacing.sm,
  },

  predictionTextContainer: {
    flex: 1,
  },

  predictionMainText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.fontWeights.semibold,
    marginBottom: 2,
    lineHeight: Typography.lineHeights.tight * Typography.sizes.base,
  },

  predictionSecondaryText: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.lineHeights.normal * Typography.sizes.sm,
  },

  noResults: {
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },

  noResultsText: {
    fontSize: Typography.sizes.sm,
    textAlign: 'center',
    lineHeight: Typography.lineHeights.relaxed * Typography.sizes.sm,
  },
});
