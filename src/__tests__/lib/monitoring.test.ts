/**
 * Tests unitaires pour le module Monitoring
 * RelancePro Africa - Système de surveillance
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import {
  alertManager,
  metricsCollector,
  healthChecker,
  createPerformanceAlert,
  createSecurityAlert,
  createBusinessAlert,
  createSystemAlert,
  trackResponseTime,
  trackError,
  trackBusinessMetric,
  type AlertSeverity,
  type AlertCategory,
} from '@/lib/monitoring';

// Clear state before each test
beforeEach(() => {
  // Reset alertManager state
  const activeAlerts = alertManager.getActiveAlerts();
  activeAlerts.forEach(a => alertManager.resolve(a.id));
});

describe('AlertManager - Alert Creation', () => {
  it('devrait créer une alerte avec les bons paramètres', () => {
    const alert = alertManager.alert('warning', 'performance', 'Test alert', { key: 'value' });

    expect(alert.severity).toBe('warning');
    expect(alert.category).toBe('performance');
    expect(alert.message).toBe('Test alert');
    expect(alert.details).toEqual({ key: 'value' });
    expect(alert.resolved).toBe(false);
    expect(alert.id).toBeDefined();
    expect(alert.timestamp).toBeInstanceOf(Date);
  });

  it('devrait générer des IDs uniques', () => {
    const alert1 = alertManager.alert('info', 'system', 'Alert 1');
    const alert2 = alertManager.alert('info', 'system', 'Alert 2');

    expect(alert1.id).not.toBe(alert2.id);
  });
});

describe('AlertManager - Alert Resolution', () => {
  it('devrait résoudre une alerte', () => {
    const alert = alertManager.alert('error', 'system', 'Test error');
    
    const result = alertManager.resolve(alert.id);

    expect(result).toBe(true);
    expect(alert.resolved).toBe(true);
    expect(alert.resolvedAt).toBeInstanceOf(Date);
  });

  it('devrait retourner false pour un ID inexistant', () => {
    const result = alertManager.resolve('non-existent-id');
    expect(result).toBe(false);
  });
});

describe('AlertManager - Get Alerts', () => {
  it('devrait récupérer les alertes actives', () => {
    alertManager.alert('warning', 'performance', 'Active alert');
    const alert = alertManager.alert('error', 'system', 'To resolve');
    alertManager.resolve(alert.id);

    const activeAlerts = alertManager.getActiveAlerts();

    expect(activeAlerts.length).toBeGreaterThanOrEqual(1);
    expect(activeAlerts.find(a => a.message === 'Active alert')).toBeDefined();
    expect(activeAlerts.find(a => a.message === 'To resolve')).toBeUndefined();
  });

  it('devrait récupérer les alertes par sévérité', () => {
    alertManager.alert('error', 'system', 'Error alert');
    alertManager.alert('warning', 'system', 'Warning alert');

    const errors = alertManager.getAlertsBySeverity('error');
    const warnings = alertManager.getAlertsBySeverity('warning');

    expect(errors.some(a => a.message === 'Error alert')).toBe(true);
    expect(warnings.some(a => a.message === 'Warning alert')).toBe(true);
  });

  it('devrait récupérer les alertes par catégorie', () => {
    alertManager.alert('info', 'business', 'Business alert');
    alertManager.alert('warning', 'performance', 'Performance alert');

    const businessAlerts = alertManager.getAlertsByCategory('business');
    const performanceAlerts = alertManager.getAlertsByCategory('performance');

    expect(businessAlerts.some(a => a.message === 'Business alert')).toBe(true);
    expect(performanceAlerts.some(a => a.message === 'Performance alert')).toBe(true);
  });
});

describe('MetricsCollector - Record Metrics', () => {
  it('devrait enregistrer une métrique', () => {
    metricsCollector.record('test_metric', 100, 'ms', { route: '/api/test' });

    const metrics = metricsCollector.getMetrics('test_metric');

    expect(metrics.length).toBeGreaterThan(0);
    expect(metrics[metrics.length - 1].value).toBe(100);
    expect(metrics[metrics.length - 1].unit).toBe('ms');
    expect(metrics[metrics.length - 1].tags).toEqual({ route: '/api/test' });
  });

  it('devrait récupérer la dernière métrique', () => {
    metricsCollector.record('latest_test', 50, 'ms');
    metricsCollector.record('latest_test', 100, 'ms');

    const latest = metricsCollector.getLatest('latest_test');

    expect(latest).not.toBeNull();
    expect(latest!.value).toBe(100);
  });

  it('devrait retourner null pour une métrique inexistante', () => {
    const latest = metricsCollector.getLatest('non_existent_metric');
    expect(latest).toBeNull();
  });
});

describe('MetricsCollector - Statistics', () => {
  beforeEach(() => {
    // Record some test metrics
    for (let i = 1; i <= 10; i++) {
      metricsCollector.record('stats_test', i * 10, 'ms');
    }
  });

  it('devrait calculer les statistiques de résumé', () => {
    const summary = metricsCollector.getSummary('stats_test');

    expect(summary).not.toBeNull();
    expect(summary!.min).toBe(10);
    expect(summary!.max).toBe(100);
    expect(summary!.avg).toBe(55); // (10+20+...+100)/10
    expect(summary!.count).toBeGreaterThanOrEqual(10);
  });

  it('devrait calculer la moyenne sur une période', () => {
    const avg = metricsCollector.getAverage('stats_test', 5);

    expect(avg).not.toBeNull();
    expect(avg).toBeGreaterThanOrEqual(10);
    expect(avg).toBeLessThanOrEqual(100);
  });
});

describe('HealthChecker - Registration', () => {
  it('devrait enregistrer un health check', () => {
    const checkName = 'test_check_' + Date.now();
    
    healthChecker.register(checkName, async () => ({
      name: checkName,
      healthy: true,
      timestamp: new Date(),
    }));

    const result = healthChecker.runCheck(checkName);

    expect(result).not.toBeNull();
  });
});

describe('HealthChecker - Run Checks', () => {
  it('devrait exécuter un health check avec succès', async () => {
    const checkName = 'success_check_' + Date.now();
    
    healthChecker.register(checkName, async () => ({
      name: checkName,
      healthy: true,
      message: 'All good',
      timestamp: new Date(),
    }));

    const result = await healthChecker.runCheck(checkName);

    expect(result).not.toBeNull();
    expect(result!.healthy).toBe(true);
    expect(result!.message).toBe('All good');
  });

  it('devrait gérer un health check en échec', async () => {
    const checkName = 'fail_check_' + Date.now();
    
    healthChecker.register(checkName, async () => ({
      name: checkName,
      healthy: false,
      message: 'Something went wrong',
      timestamp: new Date(),
    }));

    const result = await healthChecker.runCheck(checkName);

    expect(result).not.toBeNull();
    expect(result!.healthy).toBe(false);
    expect(result!.message).toBe('Something went wrong');
  });

  it('devrait retourner null pour un check non enregistré', async () => {
    const result = await healthChecker.runCheck('non_existent_check');
    expect(result).toBeNull();
  });
});

describe('Helper Functions - Create Alerts', () => {
  it('createPerformanceAlert devrait créer une alerte performance', () => {
    const alert = createPerformanceAlert('Slow query', { query: 'SELECT * FROM large_table' });

    expect(alert.category).toBe('performance');
    expect(alert.severity).toBe('warning');
    expect(alert.message).toBe('Slow query');
  });

  it('createSecurityAlert devrait créer une alerte security', () => {
    const alert = createSecurityAlert('Suspicious login attempt', { ip: '192.168.1.1' });

    expect(alert.category).toBe('security');
    expect(alert.severity).toBe('error');
    expect(alert.message).toBe('Suspicious login attempt');
  });

  it('createBusinessAlert devrait créer une alerte business', () => {
    const alert = createBusinessAlert('Payment received', { amount: 50000 });

    expect(alert.category).toBe('business');
    expect(alert.severity).toBe('info');
    expect(alert.message).toBe('Payment received');
  });

  it('createSystemAlert devrait créer une alerte system', () => {
    const alert = createSystemAlert('critical', 'Database connection lost');

    expect(alert.category).toBe('system');
    expect(alert.severity).toBe('critical');
    expect(alert.message).toBe('Database connection lost');
  });
});

describe('Helper Functions - Tracking', () => {
  it('trackResponseTime devrait enregistrer le temps de réponse', () => {
    trackResponseTime('/api/clients', 150);

    const latest = metricsCollector.getLatest('response_time');

    expect(latest).not.toBeNull();
    expect(latest!.value).toBe(150);
    expect(latest!.tags?.route).toBe('/api/clients');
  });

  it('trackResponseTime devrait créer une alerte pour les réponses lentes', () => {
    const initialAlerts = alertManager.getActiveAlerts().length;
    
    trackResponseTime('/api/slow', 6000); // > 5000ms

    const activeAlerts = alertManager.getActiveAlerts();
    const slowAlert = activeAlerts.find(a => a.message.includes('Slow response time'));

    expect(slowAlert).toBeDefined();
  });

  it('trackError devrait enregistrer une erreur', () => {
    const error = new Error('Test error');
    trackError('/api/test', error);

    const latest = metricsCollector.getLatest('errors');

    expect(latest).not.toBeNull();
    expect(latest!.tags?.route).toBe('/api/test');
  });

  it('trackBusinessMetric devrait enregistrer une métrique business', () => {
    trackBusinessMetric('payment_received', 1, { currency: 'FCFA' });

    const latest = metricsCollector.getLatest('payment_received');

    expect(latest).not.toBeNull();
    expect(latest!.value).toBe(1);
    expect(latest!.tags?.currency).toBe('FCFA');
  });
});
