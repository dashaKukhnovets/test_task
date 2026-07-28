package entity

// MetricsSummary aggregates Redis TimeSeries samples for a report window.
type MetricsSummary struct {
	TotalRequests int
	ByAction      map[string]int
	ByStatus      map[string]int
}

func NewMetricsSummary() *MetricsSummary {
	return &MetricsSummary{
		ByAction: make(map[string]int),
		ByStatus: make(map[string]int),
	}
}
