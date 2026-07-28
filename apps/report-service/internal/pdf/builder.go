package pdf

import (
	"bytes"
	"fmt"
	"log"
	"time"

	"github.com/jung-kurt/gofpdf"
	"github.com/wcharczuk/go-chart/v2"

	"github.com/screening-platform/report-service/internal/entity"
)

func Build(m *entity.MetricsSummary, from, to time.Time) ([]byte, error) {
	pdf := gofpdf.New("P", "mm", "A4", "")
	pdf.AddPage()
	pdf.SetFont("Arial", "B", 18)
	pdf.Cell(0, 12, "Screening Platform - Activity Report")
	pdf.Ln(14)
	pdf.SetFont("Arial", "", 11)
	pdf.Cell(0, 8, fmt.Sprintf("Period: %s to %s", from.Format("2006-01-02"), to.Format("2006-01-02")))
	pdf.Ln(10)
	pdf.Cell(0, 8, fmt.Sprintf("Total Requests: %d", m.TotalRequests))
	pdf.Ln(10)

	if chartBytes := renderBarChart("Requests by Action", m.ByAction); chartBytes != nil {
		pdf.SetFont("Arial", "B", 12)
		pdf.Cell(0, 8, "Requests by Action")
		pdf.Ln(6)
		imgOpts := gofpdf.ImageOptions{ImageType: "PNG", ReadDpi: true}
		pdf.RegisterImageOptionsReader("action_chart", imgOpts, bytes.NewReader(chartBytes))
		pdf.ImageOptions("action_chart", 15, pdf.GetY(), 180, 0, false, imgOpts, 0, "")
		pdf.Ln(60)
	}

	if chartBytes := renderBarChart("Success vs Failures", m.ByStatus); chartBytes != nil {
		pdf.SetFont("Arial", "B", 12)
		pdf.Cell(0, 8, "Success vs Failures")
		pdf.Ln(6)
		imgOpts := gofpdf.ImageOptions{ImageType: "PNG", ReadDpi: true}
		pdf.RegisterImageOptionsReader("status_chart", imgOpts, bytes.NewReader(chartBytes))
		pdf.ImageOptions("status_chart", 15, pdf.GetY(), 180, 0, false, imgOpts, 0, "")
	}

	var out bytes.Buffer
	if err := pdf.Output(&out); err != nil {
		return nil, err
	}
	return out.Bytes(), nil
}

func renderBarChart(title string, data map[string]int) []byte {
	var bars []chart.Value
	maxVal := 0.0
	for k, v := range data {
		if v <= 0 {
			continue
		}
		bars = append(bars, chart.Value{Label: k, Value: float64(v)})
		if float64(v) > maxVal {
			maxVal = float64(v)
		}
	}
	if len(bars) == 0 {
		return nil
	}

	yMax := maxVal * 1.15
	if yMax < 1 {
		yMax = 1
	}

	c := chart.BarChart{
		Title:    title,
		Width:    800,
		Height:   300,
		BarWidth: 60,
		Bars:     bars,
		YAxis: chart.YAxis{
			Range: &chart.ContinuousRange{Min: 0, Max: yMax},
		},
	}
	buf := bytes.NewBuffer(nil)
	if err := c.Render(chart.PNG, buf); err != nil {
		log.Printf("chart %q render failed: %v (bars=%d)", title, err, len(bars))
		return nil
	}
	return buf.Bytes()
}
