import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlertApi } from '../api/alertApi';
import { alarmService } from '../services/alarmService';

export default function DashboardScreen({ navigation }) {
  const { t } = useTranslation();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('ALL');
  const [buzzerPlaying, setBuzzerPlaying] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setBuzzerPlaying(alarmService.isAlarmPlaying());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchAlerts = useCallback(async () => {
    try {
      const data = await AlertApi.getAllAlerts();
      setAlerts(data);
    } catch (e) {
      console.warn('Failed to fetch alerts', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 8000); // Poll every 8s
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAlerts();
  };

  const handleStopAlarm = async () => {
    await alarmService.stopAlarm();
    setBuzzerPlaying(false);
  };

  const handleQuickAcknowledge = async (id) => {
    try {
      await AlertApi.acknowledgeAlert(id);
      await alarmService.stopAlarm();
      setBuzzerPlaying(false);
      fetchAlerts();
    } catch (e) {
      console.warn('Failed to acknowledge alert', e);
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    if (filter === 'CRITICAL') return a.severity === 'CRITICAL';
    if (filter === 'ACTIVE') return a.status === 'OPEN';
    return true;
  });

  const activeCount = alerts.filter((a) => a.status === 'OPEN').length;
  const criticalCount = alerts.filter((a) => a.severity === 'CRITICAL').length;
  const acknowledgedCount = alerts.filter((a) => a.status === 'ACKNOWLEDGED').length;
  const totalCount = alerts.length;

  const renderAlertItem = ({ item }) => {
    const isCritical = item.severity === 'CRITICAL';
    const isAcknowledged = item.status === 'ACKNOWLEDGED';
    const isResolved = item.status === 'RESOLVED';

    return (
      <TouchableOpacity
        style={[
          styles.alertCard,
          isCritical && styles.alertCardCritical,
          isResolved && styles.alertCardResolved,
        ]}
        onPress={() => navigation.navigate('AlertDetails', { alertId: item.id })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.severityBadge,
                isCritical
                  ? styles.badgeCritical
                  : item.severity === 'WARNING'
                  ? styles.badgeWarning
                  : styles.badgeInfo,
              ]}
            >
              <Text
                style={[
                  styles.severityBadgeText,
                  isCritical
                    ? styles.textCritical
                    : item.severity === 'WARNING'
                    ? styles.textWarning
                    : styles.textInfo,
                ]}
              >
                {item.severity}
              </Text>
            </View>

            <View
              style={[
                styles.statusPill,
                isResolved
                  ? styles.statusPillResolved
                  : isAcknowledged
                  ? styles.statusPillAcknowledged
                  : styles.statusPillOpen,
              ]}
            >
              <Text style={styles.statusPillText}>{item.status}</Text>
            </View>
          </View>

          <Text style={styles.timeText}>
            {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>

        <Text style={styles.alertTitle}>{item.title || item.type}</Text>
        <Text style={styles.alertMessage} numberOfLines={2}>
          {item.message}
        </Text>

        <View style={styles.metaRow}>
          {item.cameraId ? (
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>📹 {t('common.camera')}:</Text>
              <Text style={styles.metaValue}>{item.cameraId}</Text>
            </View>
          ) : null}

          {item.personName ? (
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>👤 {t('common.person')}:</Text>
              <Text style={styles.metaValue}>{item.personName}</Text>
            </View>
          ) : null}
        </View>

        {item.status === 'OPEN' ? (
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={styles.ackButton}
              onPress={() => handleQuickAcknowledge(item.id)}
            >
              <Text style={styles.ackButtonText}>✓ {t('dashboard.quickAcknowledge')}</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Loud Alarm Active Banner */}
      {buzzerPlaying ? (
        <View style={styles.buzzerBanner}>
          <Text style={styles.buzzerBannerText}>🚨 {t('dashboard.buzzerRinging')}</Text>
          <TouchableOpacity style={styles.stopBuzzerButton} onPress={handleStopAlarm}>
            <Text style={styles.stopBuzzerButtonText}>{t('dashboard.silenceBuzzer')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Screen Header */}
      <View style={styles.topHeader}>
        <View>
          <Text style={styles.headerTitle}>{t('dashboard.title')}</Text>
          <Text style={styles.headerSubtitle}>{t('dashboard.subtitle')}</Text>
        </View>
        <TouchableOpacity
          style={styles.refreshIconBtn}
          onPress={onRefresh}
          disabled={refreshing}
        >
          <Text style={styles.refreshIcon}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* 4 Stat Cards */}
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { borderLeftColor: '#F59E0B' }]}>
          <Text style={styles.statCount}>{activeCount}</Text>
          <Text style={styles.statLabel}>{t('dashboard.stats.activeAlerts')}</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#DC2626' }]}>
          <Text style={[styles.statCount, { color: '#DC2626' }]}>{criticalCount}</Text>
          <Text style={styles.statLabel}>{t('dashboard.stats.criticalAlerts')}</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#2563EB' }]}>
          <Text style={styles.statCount}>{acknowledgedCount}</Text>
          <Text style={styles.statLabel}>{t('dashboard.stats.acknowledged')}</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#64748B' }]}>
          <Text style={styles.statCount}>{totalCount}</Text>
          <Text style={styles.statLabel}>{t('dashboard.stats.totalAlerts')}</Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'ALL' && styles.filterChipActive]}
          onPress={() => setFilter('ALL')}
        >
          <Text style={[styles.filterChipText, filter === 'ALL' && styles.filterChipTextActive]}>
            {t('common.all')} ({alerts.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, filter === 'CRITICAL' && styles.filterChipActiveCritical]}
          onPress={() => setFilter('CRITICAL')}
        >
          <Text
            style={[
              styles.filterChipText,
              filter === 'CRITICAL' && styles.filterChipTextActiveCritical,
            ]}
          >
            🚨 {t('common.critical')} ({criticalCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, filter === 'ACTIVE' && styles.filterChipActive]}
          onPress={() => setFilter('ACTIVE')}
        >
          <Text style={[styles.filterChipText, filter === 'ACTIVE' && styles.filterChipTextActive]}>
            ⚠️ {t('common.active')} ({activeCount})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Alert Feed */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>{t('common.loading')}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredAlerts}
          keyExtractor={(item) => item.id}
          renderItem={renderAlertItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563EB']} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🛡️</Text>
              <Text style={styles.emptyText}>{t('dashboard.noAlerts')}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  buzzerBanner: {
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  buzzerBannerText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  stopBuzzerButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  stopBuzzerButtonText: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 12,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  refreshIconBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  refreshIcon: {
    fontSize: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    gap: 8,
  },
  statCard: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  statCount: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#2563EB',
  },
  filterChipActiveCritical: {
    backgroundColor: '#DC2626',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  filterChipTextActiveCritical: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  alertCardCritical: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FFFBFB',
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
  },
  alertCardResolved: {
    opacity: 0.7,
    backgroundColor: '#F8FAFC',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeCritical: {
    backgroundColor: '#FEE2E2',
  },
  badgeWarning: {
    backgroundColor: '#FEF3C7',
  },
  badgeInfo: {
    backgroundColor: '#E0F2FE',
  },
  severityBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  textCritical: {
    color: '#B91C1C',
  },
  textWarning: {
    color: '#B45309',
  },
  textInfo: {
    color: '#0369A1',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillOpen: {
    backgroundColor: '#FFEDD5',
  },
  statusPillAcknowledged: {
    backgroundColor: '#DBEAFE',
  },
  statusPillResolved: {
    backgroundColor: '#DCFCE7',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#334155',
  },
  timeText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  alertMessage: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 11,
    color: '#64748B',
    marginRight: 4,
  },
  metaValue: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E293B',
  },
  cardActions: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  ackButton: {
    backgroundColor: '#EEF2FF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  ackButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3730A3',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
});

