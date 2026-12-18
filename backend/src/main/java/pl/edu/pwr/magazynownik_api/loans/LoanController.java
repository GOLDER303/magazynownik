package pl.edu.pwr.magazynownik_api.loans;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanIssueRequestDTO;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanResponseDTO;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanReturnRequestDTO;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanReturnResponseDTO;

import java.util.List;

@RestController
@RequestMapping("/loans")
public class LoanController {
    private final LoanService loanService;

    public LoanController(LoanService loanService) {
        this.loanService = loanService;
    }

    @GetMapping
    public ResponseEntity<List<LoanResponseDTO>> getAll() {
        return ResponseEntity.ok(loanService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<LoanResponseDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(loanService.getById(id));
    }

    @PostMapping
    public ResponseEntity<LoanResponseDTO> issue(@Valid @RequestBody LoanIssueRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(loanService.issue(request));
    }

    @PostMapping("/{loanId}/returns")
    public ResponseEntity<LoanReturnResponseDTO> recordReturn(@PathVariable Integer loanId,
                                                              @Valid @RequestBody LoanReturnRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(loanService.recordReturn(loanId, request));
    }

    @PostMapping("/{loanId}/cancel")
    public ResponseEntity<LoanResponseDTO> cancel(@PathVariable Integer loanId) {
        return ResponseEntity.ok(loanService.cancel(loanId));
    }

    @PostMapping("/{loanId}/settle")
    public ResponseEntity<LoanResponseDTO> settle(@PathVariable Integer loanId) {
        return ResponseEntity.ok(loanService.settle(loanId));
    }
}