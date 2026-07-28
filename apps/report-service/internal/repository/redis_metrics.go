package repository

import (
	"context"
	"fmt"
	"strings"

	"github.com/go-redis/redis/v8"
)

// RedisMetrics reads Redis TimeSeries metric keys.
type RedisMetrics struct {
	client *redis.Client
}

func NewRedisMetrics(client *redis.Client) *RedisMetrics {
	return &RedisMetrics{client: client}
}

func (r *RedisMetrics) ListKeys(ctx context.Context) ([]string, error) {
	result, err := r.client.Do(ctx, "TS.QUERYINDEX", "action=", "status=").Result()
	if err == nil {
		if raw, ok := result.([]interface{}); ok {
			keys := make([]string, 0, len(raw))
			for _, item := range raw {
				if key, ok := item.(string); ok {
					keys = append(keys, key)
				}
			}
			return keys, nil
		}
	}

	var keys []string
	var cursor uint64
	for {
		batch, next, scanErr := r.client.Scan(ctx, cursor, "ts:*", 100).Result()
		if scanErr != nil {
			return nil, fmt.Errorf("scan metric keys: %w", scanErr)
		}
		keys = append(keys, batch...)
		cursor = next
		if cursor == 0 {
			break
		}
	}
	return keys, nil
}

// RangeSamples returns sample values for a TimeSeries key in [fromMs, toMs].
func (r *RedisMetrics) RangeSamples(ctx context.Context, key string, fromMs, toMs int64) ([]float64, error) {
	result, err := r.client.Do(ctx, "TS.RANGE", key, fromMs, toMs).Result()
	if err != nil {
		if isMissingKey(err) {
			return nil, nil
		}
		return nil, fmt.Errorf("TS.RANGE %s: %w", key, err)
	}

	rows, ok := result.([]interface{})
	if !ok {
		return nil, nil
	}

	values := make([]float64, 0, len(rows))
	for _, row := range rows {
		pair, ok := row.([]interface{})
		if !ok || len(pair) < 2 {
			continue
		}
		if val, ok := toFloat(pair[1]); ok {
			values = append(values, val)
		}
	}
	return values, nil
}

// SplitKey splits "ts:ACTION:STATUS" into parts.
func SplitKey(key string) []string {
	return strings.Split(key, ":")
}

func isMissingKey(err error) bool {
	msg := err.Error()
	return strings.Contains(msg, "TSDB: the key does not exist") ||
		strings.Contains(msg, "ERR TSDB: the key does not exist")
}

func toFloat(v interface{}) (float64, bool) {
	switch t := v.(type) {
	case float64:
		return t, true
	case int64:
		return float64(t), true
	case string:
		var n float64
		_, err := fmt.Sscan(t, &n)
		return n, err == nil
	default:
		return 0, false
	}
}
