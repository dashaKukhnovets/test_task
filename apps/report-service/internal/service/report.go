package service

import (
	"context"
	"fmt"
	"time"

	"github.com/screening-platform/report-service/internal/entity"
	"github.com/screening-platform/report-service/internal/pdf"
	"github.com/screening-platform/report-service/internal/repository"
)

type ReportService struct {
	metrics *repository.RedisMetrics
}

func NewReportService(metrics *repository.RedisMetrics) *ReportService {
	return &ReportService{metrics: metrics}
}

func (s *ReportService) Generate(ctx context.Context, from, to time.Time) ([]byte, error) {
	summary, err := s.collectMetrics(ctx, from, to)
	if err != nil {
		return nil, err
	}
	return pdf.Build(summary, from, to)
}

func (s *ReportService) collectMetrics(ctx context.Context, from, to time.Time) (*entity.MetricsSummary, error) {
	summary := entity.NewMetricsSummary()

	keys, err := s.metrics.ListKeys(ctx)
	if err != nil {
		return nil, fmt.Errorf("list metric keys: %w", err)
	}

	fromMs := from.UnixMilli()
	toMs := to.UnixMilli()
	var rangeFailures int

	for _, key := range keys {
		values, err := s.metrics.RangeSamples(ctx, key, fromMs, toMs)
		if err != nil {
			rangeFailures++
			if rangeFailures >= 3 {
				return nil, fmt.Errorf("metrics read failed repeatedly: %w", err)
			}
			continue
		}
		if values == nil {
			continue
		}

		parts := repository.SplitKey(key)
		if len(parts) < 3 {
			continue
		}
		action, status := parts[1], parts[2]

		for _, val := range values {
			n := int(val)
			summary.TotalRequests += n
			summary.ByAction[action] += n
			summary.ByStatus[status] += n
		}
	}

	return summary, nil
}
