package pdf

import (
	"testing"
	"time"

	"github.com/screening-platform/report-service/internal/entity"
)

func TestRenderBarChartEqualValues(t *testing.T) {
	data := map[string]int{"SEARCH": 2, "FETCH": 2}
	got := renderBarChart("Requests by Action", data)
	if got == nil {
		t.Fatal("expected chart bytes for equal bar values")
	}
}

func TestRenderBarChartSingleBucket(t *testing.T) {
	data := map[string]int{"SUCCESS": 4}
	got := renderBarChart("Success vs Failures", data)
	if got == nil {
		t.Fatal("expected chart bytes for a single bar")
	}
}

func TestBuildIncludesCharts(t *testing.T) {
	summary := entity.NewMetricsSummary()
	summary.TotalRequests = 4
	summary.ByAction["SEARCH"] = 4
	summary.ByStatus["SUCCESS"] = 4

	from := time.Date(2026, 7, 17, 0, 0, 0, 0, time.UTC)
	to := time.Date(2026, 7, 24, 0, 0, 0, 0, time.UTC)
	pdfBytes, err := Build(summary, from, to)
	if err != nil {
		t.Fatalf("Build: %v", err)
	}
	// Text-only PDF for this content is ~1–2KB; with two PNG charts it's much larger.
	if len(pdfBytes) < 5_000 {
		t.Fatalf("expected PDF with embedded charts, got %d bytes", len(pdfBytes))
	}
}
