package pl.edu.pwr.magazynownik_api.reports;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import pl.edu.pwr.magazynownik_api.enums.ItemKind;
import pl.edu.pwr.magazynownik_api.enums.LoanStatus;
import pl.edu.pwr.magazynownik_api.reports.dtos.AvailableStockResponseDTO;
import pl.edu.pwr.magazynownik_api.reports.dtos.LowStockAlertResponseDTO;
import pl.edu.pwr.magazynownik_api.reports.dtos.OverdueLoanResponseDTO;
import pl.edu.pwr.magazynownik_api.reports.dtos.SectionTreeResponseDTO;

import java.sql.Timestamp;
import java.util.List;

@Repository
public class ReportsRepository {
    private final JdbcTemplate jdbcTemplate;

    public ReportsRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<AvailableStockResponseDTO> findAvailableStock() {
        return jdbcTemplate.query("SELECT * FROM v_available_stock ORDER BY item_id", (resultSet, rowNumber) ->
                new AvailableStockResponseDTO(resultSet.getInt("item_id"), resultSet.getInt("item_model_id"),
                        resultSet.getString("model_name"), resultSet.getString("model_short_name"),
                        ItemKind.valueOf(resultSet.getString("kind")), resultSet.getString("unit_symbol"),
                        resultSet.getString("serial_number"), resultSet.getInt("section_id"),
                        resultSet.getString("section_name"), resultSet.getBigDecimal("qty_total"),
                        resultSet.getBigDecimal("qty_on_loan"), resultSet.getBigDecimal("qty_available")));
    }

    public List<OverdueLoanResponseDTO> findOverdueLoans() {
        return jdbcTemplate.query("SELECT * FROM v_overdue_loans ORDER BY days_overdue DESC, loan_id", (resultSet, rowNumber) ->
                new OverdueLoanResponseDTO(resultSet.getInt("loan_id"),
                        LoanStatus.valueOf(resultSet.getString("status")), resultSet.getTimestamp("issued_at").toInstant(),
                        resultSet.getObject("due_date", java.time.LocalDate.class), resultSet.getInt("days_overdue"),
                        resultSet.getInt("borrower_id"), resultSet.getString("borrower_first_name"),
                        resultSet.getString("borrower_last_name"), resultSet.getString("borrower_contact"),
                        resultSet.getString("issued_by_name"), resultSet.getInt("open_lines")));
    }

    public List<LowStockAlertResponseDTO> findLowStockAlerts() {
        return jdbcTemplate.query("SELECT * FROM v_low_stock_alerts ORDER BY item_model_id", (resultSet, rowNumber) ->
                new LowStockAlertResponseDTO(resultSet.getInt("item_model_id"), resultSet.getString("model_name"),
                        resultSet.getString("model_short_name"), resultSet.getString("category_name"),
                        resultSet.getString("unit_symbol"), resultSet.getBigDecimal("min_quantity"),
                        resultSet.getBigDecimal("qty_total"), resultSet.getBigDecimal("qty_available"),
                        resultSet.getBigDecimal("qty_missing")));
    }

    public List<SectionTreeResponseDTO> findSectionTree() {
        return jdbcTemplate.query("SELECT * FROM v_section_tree ORDER BY path", (resultSet, rowNumber) ->
                new SectionTreeResponseDTO(resultSet.getInt("section_id"),
                        resultSet.getObject("parent_section_id", Integer.class), resultSet.getString("section_name"),
                        resultSet.getString("section_type_code"), resultSet.getString("section_type_name"),
                        resultSet.getBoolean("is_active"), resultSet.getInt("depth"), resultSet.getString("path")));
    }
}