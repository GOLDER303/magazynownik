package pl.edu.pwr.magazynownik_api.loans;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanIssueRequestDTO;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@ExtendWith(MockitoExtension.class)
class LoanServiceTest {
    @Mock
    private LoanRepository loanRepository;

    @InjectMocks
    private LoanService loanService;

    @Test
    void issueExplicitlyReportsNotImplemented() {
        LoanIssueRequestDTO request = new LoanIssueRequestDTO(1, 2, null, null, List.of());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> loanService.issue(request));

        assertEquals(HttpStatus.NOT_IMPLEMENTED, exception.getStatusCode());
    }
}