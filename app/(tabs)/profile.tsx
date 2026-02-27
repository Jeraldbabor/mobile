import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    ScrollView,
    Platform,
    Image,
    ActivityIndicator,
} from 'react-native';
import { useAuth } from '@/context/auth';
import { useColorScheme } from '@/hooks/use-color-scheme';
import * as ImagePicker from 'expo-image-picker';
import api from '@/lib/api';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
    const { user, logout, refreshUser, token } = useAuth();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [uploading, setUploading] = React.useState(false);

    const theme = {
        bg: isDark ? '#0F172A' : '#F8FAFC',
        card: isDark ? '#1E293B' : '#FFFFFF',
        text: isDark ? '#F1F5F9' : '#1E293B',
        textSecondary: isDark ? '#94A3B8' : '#64748B',
        border: isDark ? '#334155' : '#E2E8F0',
        accent: '#3B82F6',
        red: '#EF4444',
    };

    const handleLogout = () => {
        if (Platform.OS === 'web') {
            logout();
        } else {
            Alert.alert('Logout', 'Are you sure you want to sign out?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: logout },
            ]);
        }
    };

    const pickImage = async () => {
        // Request permissions
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to make this work!');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            uploadImage(result.assets[0].uri);
        }
    };

    const uploadImage = async (uri: string) => {
        setUploading(true);
        try {
            const formData = new FormData();

            const filename = uri.split('/').pop() || `avatar-${Date.now()}.jpg`;
            const match = /\.(\w+)$/.exec(filename);
            const type = match ? `image/${match[1]}` : 'image/jpeg';

            if (Platform.OS === 'web') {
                // On web, we need to fetch the local blob URI and append the actual blob
                const response = await fetch(uri);
                const blob = await response.blob();
                formData.append('profile_image', blob, filename);
            } else {
                // Ensure we handle android local URIs correctly
                let cleanUri = uri;
                if (Platform.OS === 'ios' && !uri.startsWith('file://')) {
                    cleanUri = `file://${uri}`;
                } else if (Platform.OS === 'android' && !uri.startsWith('file://') && !uri.startsWith('content://')) {
                    cleanUri = `file://${uri}`;
                }

                formData.append('profile_image', {
                    uri: cleanUri,
                    name: filename,
                    type: type,
                } as any);
            }

            const response = await fetch(`${api.defaults.baseURL}/mobile/profile-image`, {
                method: 'POST',
                body: formData,
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Server Validation Error:', errorData);

                let errorMsg = errorData.message || 'Upload failed';
                if (errorData.errors && errorData.errors.profile_image) {
                    errorMsg = errorData.errors.profile_image[0];
                }

                throw new Error(errorMsg);
            }

            await refreshUser();
            Alert.alert('Success', 'Profile image updated successfully.');
        } catch (error: any) {
            console.error('Upload Error:', error);
            Alert.alert('Error', error.message || 'Failed to update profile image.');
        } finally {
            setUploading(false);
        }
    };

    const getRoleBadge = () => {
        const colors: Record<string, { bg: string; text: string }> = {
            parent: { bg: '#3B82F620', text: '#3B82F6' },
            teacher: { bg: '#10B98120', text: '#10B981' },
            principal: { bg: '#F59E0B20', text: '#F59E0B' },
            student: { bg: '#8B5CF620', text: '#8B5CF6' },
        };
        const c = colors[user?.role || ''] || { bg: '#6B728020', text: '#6B7280' };
        return c;
    };

    const badge = getRoleBadge();

    const InfoRow = ({ label, value }: { label: string; value: string }) => (
        <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{label}</Text>
            <Text style={[styles.infoValue, { color: theme.text }]}>{value}</Text>
        </View>
    );

    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.bg }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: theme.card }]}>
                <TouchableOpacity onPress={pickImage} disabled={uploading} style={styles.avatarContainer}>
                    {uploading ? (
                        <View style={[styles.avatar, { backgroundColor: theme.accent + '20' }]}>
                            <ActivityIndicator color={theme.accent} size="large" />
                        </View>
                    ) : user?.profile_image_url ? (
                        <View style={styles.imageWrapper}>
                            <Image
                                source={{ uri: user.profile_image_url }}
                                style={styles.avatarImage}
                            />
                            <View style={styles.editIconBadge}>
                                <Ionicons name="camera" size={14} color="#FFF" />
                            </View>
                        </View>
                    ) : (
                        <View style={[styles.avatar, { backgroundColor: theme.accent + '20' }]}>
                            <Text style={[styles.avatarText, { color: theme.accent }]}>
                                {user?.name?.charAt(0).toUpperCase() || '?'}
                            </Text>
                            <View style={styles.editIconBadge}>
                                <Ionicons name="camera" size={14} color="#FFF" />
                            </View>
                        </View>
                    )}
                </TouchableOpacity>
                <Text style={[styles.name, { color: theme.text }]}>{user?.name}</Text>
                <Text style={[styles.email, { color: theme.textSecondary }]}>{user?.email}</Text>
                <View style={[styles.roleBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.roleText, { color: badge.text }]}>
                        {user?.role?.charAt(0).toUpperCase()}{user?.role?.slice(1)}
                    </Text>
                </View>
            </View>

            {/* Info Card */}
            <View style={styles.content}>
                <View style={[styles.infoCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>Account Information</Text>
                    <InfoRow label="Full Name" value={user?.name || '—'} />
                    <InfoRow label="Email" value={user?.email || '—'} />
                    <InfoRow label="Role" value={user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : '—'} />
                    <InfoRow label="School" value={user?.school?.name || '—'} />
                </View>

                {/* About */}
                <View style={[styles.infoCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>About</Text>
                    <InfoRow label="App" value="CampusEye GateSystem" />
                    <InfoRow label="Version" value="1.0.0" />
                </View>

                {/* Logout Button */}
                <TouchableOpacity
                    style={[styles.logoutButton, { backgroundColor: theme.red + '15', borderColor: theme.red + '30' }]}
                    onPress={handleLogout}
                    activeOpacity={0.7}
                >
                    <Text style={[styles.logoutText, { color: theme.red }]}>Sign Out</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        alignItems: 'center',
        paddingTop: 70,
        paddingBottom: 32,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 5,
        marginBottom: 8,
    },
    avatarContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    imageWrapper: {
        position: 'relative',
    },
    avatar: {
        width: 72,
        height: 72,
        borderRadius: 36,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    avatarImage: {
        width: 72,
        height: 72,
        borderRadius: 36,
        marginBottom: 12,
    },
    avatarText: { fontSize: 28, fontWeight: '800' },
    editIconBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#3B82F6',
        width: 26,
        height: 26,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#FFF',
    },
    name: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
    email: { fontSize: 14, marginTop: 4 },
    roleBadge: {
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 4,
        marginTop: 10,
    },
    roleText: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
    content: { padding: 24, paddingBottom: 120 },
    infoCard: {
        borderRadius: 24,
        borderWidth: 1,
        padding: 24,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
    },
    cardTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    infoLabel: { fontSize: 14 },
    infoValue: { fontSize: 15, fontWeight: '600' },
    logoutButton: {
        borderRadius: 20,
        paddingVertical: 18,
        alignItems: 'center',
        borderWidth: 1,
        marginTop: 12,
    },
    logoutText: { fontSize: 18, fontWeight: '800' },
});
