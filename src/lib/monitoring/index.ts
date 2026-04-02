/**
 * RelancePro Africa - Monitoring & Alerts Module
 * Système de surveillance et d'alertes pour la production
 */

import { logger } from '@/lib/logger';

// =====================================================
// Types
// =====================================================

export type AlertSeverity = 'info' | 'warning' | 'error' | 'critical';
export type AlertCategory = 'performance' | 'security' | 'business' | 'system';

export interface Alert {
  id: string;
  timestamp: Date;
  severity: AlertSeverity;
  category: AlertCategory;
  message: string;
  details?: Record<string, unknown>;
  resolved: boolean;
  resolvedAt?: Date;
}

export interface MetricData {
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
  tags?: Record<string, string>;
}

export interface HealthCheckResult {
  name: string;
  healthy: boolean;
  latency?: number;
  message?: string;
  timestamp: Date;
}

// =====================================================
// Alert Manager
// =====================================================

class AlertManager {
  private alerts: Alert[] = [];
  private handlers: ((alert: Alert) => void)[] = [];
  private maxAlerts = 1000;

  /**
   * Create and dispatch a new alert
   */
  alert(
    severity: AlertSeverity,
    category: AlertCategory,
    message: string,
    details?: Record<string, unknown>
  ): Alert {
    const alert: Alert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      severity,
      category,
      message,
      details,
      resolved: false,
    };

    this.alerts.push(alert);

    // Trim old alerts
    if (this.alerts.length > this.maxAlerts) {
      this.alerts = this.alerts.slice(-this.maxAlerts);
    }

    // Log the alert
    const logMethod = severity === 'critical' || severity === 'error' 
      ? logger.error 
      : severity === 'warning' 
        ? logger.warn 
        : logger.info;
    
    logMethod.call(logger, 'ALERT', `[${severity.toUpperCase()}] ${message}`, details);

    // Notify handlers
    this.handlers.forEach(handler => {
      try {
        handler(alert);
      } catch (error) {
        logger.error('ALERT', 'Error in alert handler', error);
      }
    });

    return alert;
  }

  /**
   * Register an alert handler
   */
  onAlert(handler: (alert: Alert) => void): void {
    this.handlers.push(handler);
  }

  /**
   * Resolve an alert
   */
  resolve(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      alert.resolvedAt = new Date();
      logger.info('ALERT', `Alert resolved: ${alert.message}`);
      return true;
    }
    return false;
  }

  /**
   * Get active alerts
   */
  getActiveAlerts(): Alert[] {
    return this.alerts.filter(a => !a.resolved);
  }

  /**
   * Get alerts by severity
   */
  getAlertsBySeverity(severity: AlertSeverity): Alert[] {
    return this.alerts.filter(a => a.severity === severity);
  }

  /**
   * Get alerts by category
   */
  getAlertsByCategory(category: AlertCategory): Alert[] {
    return this.alerts.filter(a => a.category === category);
  }

  /**
   * Clear resolved alerts older than specified days
   */
  clearOldAlerts(daysOld = 7): number {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysOld);
    
    const initialCount = this.alerts.length;
    this.alerts = this.alerts.filter(a => !a.resolved || (a.resolvedAt && a.resolvedAt > cutoff));
    
    return initialCount - this.alerts.length;
  }
}

// =====================================================
// Metrics Collector
// =====================================================

class MetricsCollector {
  private metrics: Map<string, MetricData[]> = new Map();
  private maxMetricsPerName = 1000;

  /**
   * Record a metric
   */
  record(name: string, value: number, unit: string, tags?: Record<string, string>): void {
    const metric: MetricData = {
      name,
      value,
      unit,
      timestamp: new Date(),
      tags,
    };

    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    const metrics = this.metrics.get(name)!;
    metrics.push(metric);

    // Trim old metrics
    if (metrics.length > this.maxMetricsPerName) {
      this.metrics.set(name, metrics.slice(-this.maxMetricsPerName));
    }
  }

  /**
   * Get metrics by name
   */
  getMetrics(name: string): MetricData[] {
    return this.metrics.get(name) || [];
  }

  /**
   * Get latest metric value
   */
  getLatest(name: string): MetricData | null {
    const metrics = this.metrics.get(name);
    return metrics && metrics.length > 0 ? metrics[metrics.length - 1] : null;
  }

  /**
   * Calculate average over time period
   */
  getAverage(name: string, minutesBack = 5): number | null {
    const metrics = this.metrics.get(name);
    if (!metrics || metrics.length === 0) return null;

    const cutoff = new Date();
    cutoff.setMinutes(cutoff.getMinutes() - minutesBack);

    const recentMetrics = metrics.filter(m => m.timestamp >= cutoff);
    if (recentMetrics.length === 0) return null;

    const sum = recentMetrics.reduce((acc, m) => acc + m.value, 0);
    return sum / recentMetrics.length;
  }

  /**
   * Get summary statistics
   */
  getSummary(name: string): { min: number; max: number; avg: number; count: number } | null {
    const metrics = this.metrics.get(name);
    if (!metrics || metrics.length === 0) return null;

    const values = metrics.map(m => m.value);
    return {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      count: values.length,
    };
  }
}

// =====================================================
// Health Checker
// =====================================================

class HealthChecker {
  private checks: Map<string, () => Promise<HealthCheckResult>> = new Map();

  /**
   * Register a health check
   */
  register(name: string, check: () => Promise<HealthCheckResult>): void {
    this.checks.set(name, check);
  }

  /**
   * Run a specific health check
   */
  async runCheck(name: string): Promise<HealthCheckResult | null> {
    const check = this.checks.get(name);
    if (!check) return null;

    try {
      return await check();
    } catch (error) {
      return {
        name,
        healthy: false,
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date(),
      };
    }
  }

  /**
   * Run all health checks
   */
  async runAll(): Promise<HealthCheckResult[]> {
    const results: HealthCheckResult[] = [];

    for (const [name] of this.checks) {
      const result = await this.runCheck(name);
      if (result) results.push(result);
    }

    return results;
  }
}

// =====================================================
// Pre-configured Alerts
// =====================================================

export function createPerformanceAlert(
  message: string,
  details?: Record<string, unknown>
): Alert {
  return alertManager.alert('warning', 'performance', message, details);
}

export function createSecurityAlert(
  message: string,
  details?: Record<string, unknown>
): Alert {
  return alertManager.alert('error', 'security', message, details);
}

export function createBusinessAlert(
  message: string,
  details?: Record<string, unknown>
): Alert {
  return alertManager.alert('info', 'business', message, details);
}

export function createSystemAlert(
  severity: AlertSeverity,
  message: string,
  details?: Record<string, unknown>
): Alert {
  return alertManager.alert(severity, 'system', message, details);
}

// =====================================================
// Singleton Instances
// =====================================================

export const alertManager = new AlertManager();
export const metricsCollector = new MetricsCollector();
export const healthChecker = new HealthChecker();

// =====================================================
// Response time tracking helper
// =====================================================

export function trackResponseTime(route: string, duration: number): void {
  metricsCollector.record('response_time', duration, 'ms', { route });
  
  // Alert on slow responses
  if (duration > 5000) {
    createPerformanceAlert(`Slow response time: ${route}`, { duration, route });
  }
}

// Error rate tracking helper
export function trackError(route: string, error: Error): void {
  metricsCollector.record('errors', 1, 'count', { route, type: error.name });
  
  // Alert on critical errors
  if (error.message.includes('database') || error.message.includes('connection')) {
    createSystemAlert('error', `System error on ${route}: ${error.message}`, { 
      route, 
      error: error.message 
    });
  }
}

// Business metrics tracking
export function trackBusinessMetric(
  metric: 'reminder_sent' | 'payment_received' | 'client_created' | 'debt_created',
  value: number = 1,
  details?: Record<string, string>
): void {
  metricsCollector.record(metric, value, 'count', details);
}

// Export types
export type { AlertManager, MetricsCollector, HealthChecker };
