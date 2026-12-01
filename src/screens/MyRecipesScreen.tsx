import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { YStack, XStack, Text, Button } from 'tamagui';
import { ArrowLeft, BookOpen, Plus, Trash2 } from 'lucide-react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Recipe, RootStackParamList } from '../types/recipe';
import { useAppDispatch, useAppSelector } from '../redux/store';
import { selectIsDarkMode } from '../redux/themeSlice';
import { selectUser } from '../redux/authSlice';
import { removeFavorite } from '../redux/favoriteSlice';
import { deleteRecipe, getMyRecipes } from '../services/recipeService';
import { RecipeCard } from '../components/RecipeCard';

export const MyRecipesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useAppDispatch();
  const isDarkMode = useAppSelector(selectIsDarkMode);
  const user = useAppSelector(selectUser);
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchMyRecipes = useCallback(async () => {
    if (!user) return;
    try {
      setErrorMessage(null);
      const data = await getMyRecipes(user.id);
      setRecipes(data);
    } catch {
      setErrorMessage('Không thể tải danh sách món bạn đã tạo. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.id]);

  // Tải lại mỗi khi màn hình được focus (vd: vừa đăng món mới xong quay lại)
  useFocusEffect(
    useCallback(() => {
      fetchMyRecipes();
    }, [fetchMyRecipes])
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchMyRecipes();
  };

  const handleDelete = (recipe: Recipe) => {
    Alert.alert('Xóa công thức', `Bạn có chắc muốn xóa món "${recipe.title}" không?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            setDeletingId(recipe.id);
            await deleteRecipe(recipe.id);
            setRecipes((prev) => prev.filter((r) => r.id !== recipe.id));
            // Nếu món này đang nằm trong danh sách yêu thích thì gỡ luôn
            dispatch(removeFavorite(recipe.id));
          } catch {
            Alert.alert('Lỗi', 'Không thể xóa món này. Vui lòng thử lại!');
          } finally {
            setDeletingId(null);
          }
        },
      },
    ]);
  };

  const textColor = isDarkMode ? '#f8fafc' : '#0f172a';
  const subColor = isDarkMode ? '#94a3b8' : '#64748b';

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: isDarkMode ? '#0f172a' : '#f8fafc' }}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={['#ea580c']} />
        }
      >
        {/* Header */}
        <XStack alignItems="center" gap={12} marginBottom={8}>
          <TouchableOpacity
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
              borderWidth: 1,
              borderColor: isDarkMode ? '#334155' : '#e2e8f0',
              justifyContent: 'center',
              alignItems: 'center',
            }}
            onPress={() => navigation.goBack()}
          >
            <ArrowLeft size={18} color={textColor} />
          </TouchableOpacity>
          <Text fontSize={20} fontWeight="800" color={textColor}>
            Món Đã Tạo ({recipes.length})
          </Text>
        </XStack>
        <Text fontSize={13} color={subColor} marginBottom={16} marginLeft={4}>
          Những công thức do bạn đăng tải. Nhấn vào món để xem chi tiết, hoặc nhấn biểu tượng thùng rác để xóa.
        </Text>

        {isLoading ? (
          <YStack paddingVertical={40} alignItems="center" gap={12}>
            <ActivityIndicator size="large" color="#ea580c" />
            <Text fontSize={13} color={subColor}>
              Đang tải công thức của bạn...
            </Text>
          </YStack>
        ) : errorMessage ? (
          <YStack paddingVertical={30} alignItems="center" gap={12}>
            <Text fontSize={14} color="#dc2626" textAlign="center">
              {errorMessage}
            </Text>
            <Button size="sm" backgroundColor="#ea580c" onPress={fetchMyRecipes}>
              <Text color="#ffffff" fontWeight="700">
                Thử lại
              </Text>
            </Button>
          </YStack>
        ) : recipes.length === 0 ? (
          <YStack paddingVertical={48} alignItems="center" gap={12}>
            <View
              style={[styles.emptyIconCircle, { backgroundColor: isDarkMode ? '#7c2d12' : '#ffedd5' }]}
            >
              <BookOpen size={40} color="#ea580c" />
            </View>
            <Text fontSize={16} fontWeight="700" color={isDarkMode ? '#f8fafc' : '#334155'}>
              Bạn chưa tạo món nào
            </Text>
            <Text fontSize={13} color={subColor} textAlign="center" maxWidth={280}>
              Hãy chia sẻ công thức đầu tiên của bạn để mọi người cùng thưởng thức nhé!
            </Text>
            <Button
              size="sm"
              marginTop={8}
              backgroundColor="#ea580c"
              onPress={() => navigation.navigate('CreateRecipe')}
            >
              <XStack alignItems="center" gap={6}>
                <Plus size={16} color="#ffffff" />
                <Text color="#ffffff" fontWeight="700">
                  Đăng công thức mới
                </Text>
              </XStack>
            </Button>
          </YStack>
        ) : (
          <XStack flexWrap="wrap" justifyContent={isTablet ? 'space-between' : 'center'}>
            {recipes.map((recipe) => (
              <View
                key={recipe.id}
                style={{ width: isTablet ? '48%' : '100%', position: 'relative' }}
              >
                <RecipeCard
                  recipe={recipe}
                  isTabletOrLandscape={false}
                  onPress={() =>
                    navigation.navigate('RecipeDetail', { recipeId: recipe.id, recipe })
                  }
                />
                {/* Nút xóa món (đặt góc trên bên trái ảnh, đối diện nút thả tim) */}
                <TouchableOpacity
                  style={[
                    styles.deleteButton,
                    { backgroundColor: isDarkMode ? 'rgba(127, 29, 29, 0.95)' : 'rgba(254, 226, 226, 0.95)' },
                  ]}
                  onPress={() => handleDelete(recipe)}
                  disabled={deletingId === recipe.id}
                  activeOpacity={0.8}
                >
                  {deletingId === recipe.id ? (
                    <ActivityIndicator size="small" color="#dc2626" />
                  ) : (
                    <Trash2 size={18} color="#dc2626" />
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </XStack>
        )}
      </ScrollView>

      {/* Nút (+) đăng công thức mới */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreateRecipe')}
        activeOpacity={0.85}
      >
        <Plus size={24} color="#ffffff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    zIndex: 5,
  },
  fab: {
    position: 'absolute',
    bottom: 25,
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#ea580c',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 6,
  },
});