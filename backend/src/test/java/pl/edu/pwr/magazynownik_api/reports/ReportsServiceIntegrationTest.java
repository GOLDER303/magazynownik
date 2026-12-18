package pl.edu.pwr.magazynownik_api.reports;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertNotNull;

@SpringBootTest
class ReportsServiceIntegrationTest {
    @Autowired
    private ReportsService reportsService;

    @Test
    void allMigrationViewsCanBeQueried() {
        assertNotNull(reportsService.getAvailableStock());
        assertNotNull(reportsService.getOverdueLoans());
        assertNotNull(reportsService.getLowStockAlerts());
        assertNotNull(reportsService.getSectionTree());
    }
}