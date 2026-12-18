package pl.edu.pwr.magazynownik_api.reports;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.edu.pwr.magazynownik_api.reports.dtos.AvailableStockResponseDTO;
import pl.edu.pwr.magazynownik_api.reports.dtos.LowStockAlertResponseDTO;
import pl.edu.pwr.magazynownik_api.reports.dtos.OverdueLoanResponseDTO;
import pl.edu.pwr.magazynownik_api.reports.dtos.SectionTreeResponseDTO;

import java.util.List;

@Service
public class ReportsService {
    private final ReportsRepository reportsRepository;

    public ReportsService(ReportsRepository reportsRepository) {
        this.reportsRepository = reportsRepository;
    }

    @Transactional(readOnly = true)
    public List<AvailableStockResponseDTO> getAvailableStock() {
        return reportsRepository.findAvailableStock();
    }

    @Transactional(readOnly = true)
    public List<OverdueLoanResponseDTO> getOverdueLoans() {
        return reportsRepository.findOverdueLoans();
    }

    @Transactional(readOnly = true)
    public List<LowStockAlertResponseDTO> getLowStockAlerts() {
        return reportsRepository.findLowStockAlerts();
    }

    @Transactional(readOnly = true)
    public List<SectionTreeResponseDTO> getSectionTree() {
        return reportsRepository.findSectionTree();
    }
}