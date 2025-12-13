import AsyncStorage from "@react-native-async-storage/async-storage";

type StorageItemType = "players";

export const setStorageItem = async (
  key: StorageItemType,
  value: unknown
): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Error setting item:", error);
  }
};

export const getStorageItem = async (
  key: StorageItemType
): Promise<unknown | null> => {
  try {
    const value = await AsyncStorage.getItem(key);
    return value != null ? JSON.parse(value) : null;
  } catch (error) {
    console.error("Error getting item:", error);
    return null;
  }
};

export const removeStorageItem = async (key: StorageItemType) => {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.error("Error removing item:", error);
  }
};

export const mergeStorageItemArray = async (
  key: StorageItemType,
  values: unknown[]
): Promise<void> => {
  try {
    const storageItems = await AsyncStorage.getItem(key);
    let items = storageItems ? JSON.parse(storageItems) : [];
    items = [...items, ...values];

    await AsyncStorage.setItem(key, JSON.stringify(items));
  } catch (error) {
    console.error("Error merging item array:", error);
  }
};

export const mergeStorageItem = async (
  key: StorageItemType,
  value: unknown
): Promise<void> => {
  try {
    await AsyncStorage.mergeItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Error merging item:", error);
  }
};

export const clearStorage = async () => {
  try {
    await AsyncStorage.clear();
  } catch (error) {
    console.error("Error clearing AsyncStorage:", error);
  }
};

export const getAllStorageKeys = async (): Promise<readonly string[]> => {
  try {
    return await AsyncStorage.getAllKeys();
  } catch (error) {
    console.error("Error getting all keys:", error);
    return [];
  }
};

export const getAllStorageItems = async (): Promise<
  Record<string, unknown>
> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const items = await AsyncStorage.multiGet(keys);
    return items.reduce((accumulator, [key, value]) => {
      accumulator[key] = value ? JSON.parse(value) : null;
      return accumulator;
    }, {} as Record<string, unknown>);
  } catch (error) {
    console.error("Error getting all items:", error);
    return {};
  }
};
