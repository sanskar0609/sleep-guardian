import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert as NativeAlert,
  StatusBar,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlertApi } from '../api/alertApi';
import { alarmService } from '../services/alarmService';

export default function AlertDetailsScreen({ route, navigation }) {
  const { t } = useTranslation();
  const alertId = route.params?.alertId;
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [isBuzzerActive, setIsBuzzerActive] = useState(false);

  useEffect(() => {
    setIsBuzzerActive(alarmService.isAlarmPlaying());
    loadAlert();
  }, [alertId]);

  const loadAlert = async () => {
    try {
      const all = await AlertApi.getAllAlerts();
      const found = all.find((a) => a.id === alertId);
      if (found) {
        setAlert(found);
      }
    } catch (e) {
      console.warn('Error loading alert details', e);
    } finally {
      setLoading(false);
    }
  };

  const handleStopAlarm = async () => {
    await alarmService.stopAlarm();
    setIsBuzzerActive(false);
    NativeAlert.alert(t('common.success'), 'Alarm buzzer stopped.');
  };

  const handleAcknowledge = async () => {
    if (!alert) return;
    setActionLoading(true);
    try {
      const updated = await AlertApi.acknowledgeAlert(alert.id);
      await alarmService.stopAlarm();
      setIsBuzzerActive(false);
      setAlert(updated);
      NativeAlert.alert(t('common.success'), t('alertDetails.alertAcknowledgedSuccess'));
    } catch (e) {
      NativeAlert.alert(t('common.error'), e.message || 'Failed to acknowledge alert');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolve = async () => {
    if (!alert) return;
    setActionLoading(true);
    try {
      const updated = await AlertApi.resolveAlert(alert.id);
      await alarmService.stopAlarm();
      setIsBuzzerActive(false);
      setAlert(updated);
      NativeAlert.alert(t('common.success'), t('alertDetails.alertResolvedSuccess'));
    } catch (e) {
      NativeAlert.alert(t('common.error'), e.message || 'Failed to resolve alert');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>{t('common.loading')}</Text>
      </View>
    );
  }

  if (!alert) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Alert not found.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>{t('common.back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isCritical = alert.severity === 'CRITICAL';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <StatusBar barStyle="light-content" backgroundColor={isCritical ? '#DC2626' : '#2563EB'} />

      {/* Hero Banner */}
      <View style={[styles.heroBanner, isCritical ? styles.heroCritical : styles.heroWarning]}>
        <Text style={styles.heroBadge}>{alert.severity} SEVERITY</Text>
        <Text style={styles.heroTitle}>{alert.title || alert.type}</Text>
        <Text style={styles.heroSubtitle}>
          {new Date(alert.createdAt).toLocaleString()}
        </Text>
      </View>

      {/* Stop Buzzer Button if currently sounding */}
      {isBuzzerActive ? (
        <TouchableOpacity style={styles.stopAlarmCard} onPress={handleStopAlarm}>
          <Text style={styles.stopAlarmIcon}>🔊🛑</Text>
          <View style={styles.stopAlarmTexts}>
            <Text style={styles.stopAlarmTitle}>{t('alertDetails.stopAlarmBtn')}</Text>
            <Text style={styles.stopAlarmSubtitle}>Tap to immediately silence loud buzzer</Text>
          </View>
        </TouchableOpacity>
      ) : null}

      {/* Details Card */}
      <View style={styles.detailsCard}>
        <Text style={styles.sectionHeading}>{t('alertDetails.title')}</Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('alertDetails.currentStatus')}:</Text>
          <View style={[styles.statusBadge, styles[`status_${alert.status}`]]}>
            <Text style={styles.statusBadgeText}>{alert.status}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('alertDetails.cameraSource')}:</Text>
          <Text style={styles.infoValue}>{alert.cameraId || 'N/A'}</Text>
        </View>

        {alert.personName ? (
          <>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{t('alertDetails.associatedResident')}:</Text>
              <Text style={styles.infoValue}>{alert.personName}</Text>
            </View>
          </>
        ) : null}

        <View style={styles.divider} />

        <View style={styles.descSection}>
          <Text style={styles.descLabel}>{t('alertDetails.description')}:</Text>
          <Text style={styles.descText}>{alert.message}</Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actionGroup}>
        {alert.status === 'OPEN' ? (
          <TouchableOpacity
            style={[styles.actionBtn, styles.ackBtn, actionLoading && styles.btnDisabled]}
            onPress={handleAcknowledge}
            disabled={actionLoading}
          >
            <Text style={styles.ackBtnText}>✓ {t('alertDetails.acknowledgeBtn')}</Text>
          </TouchableOpacity>
        ) : null}

        {alert.status !== 'RESOLVED' ? (
          <TouchableOpacity
            style={[styles.actionBtn, styles.resolveBtn, actionLoading && styles.btnDisabled]}
            onPress={handleResolve}
            disabled={actionLoading}
          >
            <Text style={styles.resolveBtnText}>✅ {t('alertDetails.resolveBtn')}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.resolvedBox}>
            <Text style={styles.resolvedBoxText}>✓ This incident has been marked as resolved.</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    paddingBottom: 40,
  },
  heroBanner: {
    padding: 24,
    paddingTop: 28,
  },
  heroCritical: {
    backgroundColor: '#DC2626',
  },
  heroWarning: {
    backgroundColor: '#D97706',
  },
  heroBadge: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  heroSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 12,
  },
  stopAlarmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#DC2626',
    margin: 16,
    marginBottom: 0,
    borderRadius: 14,
    padding: 16,
  },
  stopAlarmIcon: {
    fontSize: 28,
    marginRight: 14,
  },
  stopAlarmTexts: {
    flex: 1,
  },
  stopAlarmTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#DC2626',
  },
  stopAlarmSubtitle: {
    fontSize: 12,
    color: '#7F1D1D',
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  infoLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  descSection: {
    marginTop: 4,
  },
  descLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    marginBottom: 6,
  },
  descText: {
    fontSize: 14,
    color: '#1E293B',
    lineHeight: 20,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  status_OPEN: {
    backgroundColor: '#FFEDD5',
  },
  status_ACKNOWLEDGED: {
    backgroundColor: '#DBEAFE',
  },
  status_RESOLVED: {
    backgroundColor: '#DCFCE7',
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  actionGroup: {
    paddingHorizontal: 16,
    gap: 12,
  },
  actionBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ackBtn: {
    backgroundColor: '#2563EB',
  },
  ackBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  resolveBtn: {
    backgroundColor: '#16A34A',
  },
  resolveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  resolvedBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  resolvedBoxText: {
    color: '#15803D',
    fontSize: 13,
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
  },
  errorText: {
    fontSize: 15,
    color: '#DC2626',
    marginBottom: 16,
  },
  backBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

