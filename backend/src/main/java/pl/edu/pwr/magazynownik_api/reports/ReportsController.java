package pl.edu.pwr.magazynownik_api.reports;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.edu.pwr.magazynownik_api.reports.dtos.AvailableStockResponseDTO;
import pl.edu.pwr.magazynownik_api.reports.dtos.LowStockAlertResponseDTO;
import pl.edu.pwr.magazynownik_api.reports.dtos.OverdueLoanResponseDTO;
import pl.edu.pwr.magazynownik_api.reports.dtos.SectionTreeResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/reports")
public class ReportsController {
    private final ReportsService reportsService;

    public ReportsController(ReportsService reportsService) {
        this.reportsService = reportsService;
    }

    @GetMapping("/available-stock")
    public ResponseEntity<List<AvailableStockResponseDTO>> getAvailableStock() {
        return ResponseEntity.ok(reportsService.getAvailableStock());
    }

    @GetMapping("/overdue-loans")
    public ResponseEntity<List<OverdueLoanResponseDTO>> getOverdueLoans() {
        return ResponseEntity.ok(reportsService.getOverdueLoans());
    }

    @GetMapping("/low-stock-alerts")
    public ResponseEntity<List<LowStockAlertResponseDTO>> getLowStockAlerts() {
        return ResponseEntity.ok(reportsService.getLowStockAlerts());
    }

    @GetMapping("/section-tree")
    public ResponseEntity<List<SectionTreeResponseDTO>> getSectionTree() {
        return ResponseEntity.ok(reportsService.getSectionTree());
    }
}