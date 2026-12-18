package pl.edu.pwr.magazynownik_api.loans;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanIssueRequestDTO;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanLineResponseDTO;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanResponseDTO;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanReturnRequestDTO;
import pl.edu.pwr.magazynownik_api.loans.dtos.LoanReturnResponseDTO;

import java.util.List;

@Service
public class LoanService {
    private final LoanRepository loanRepository;

    public LoanService(LoanRepository loanRepository) {
        this.loanRepository = loanRepository;
    }

    @Transactional(readOnly = true)
    public List<LoanResponseDTO> getAll() {
        return loanRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public LoanResponseDTO getById(Integer id) {
        return toResponse(findLoan(id));
    }

    public LoanResponseDTO issue(LoanIssueRequestDTO request) {
        throw notImplemented("Loan issuance");
    }

    public LoanReturnResponseDTO recordReturn(Integer loanId, LoanReturnRequestDTO request) {
        throw notImplemented("Loan return recording");
    }

    public LoanResponseDTO cancel(Integer loanId) {
        throw notImplemented("Loan cancellation");
    }

    public LoanResponseDTO settle(Integer loanId) {
        throw notImplemented("Loan settlement");
    }

    private Loan findLoan(Integer id) {
        return loanRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found"));
    }

    private ResponseStatusException notImplemented(String operation) {
        return new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, operation + " is not implemented");
    }

    private LoanResponseDTO toResponse(Loan loan) {
        List<LoanLineResponseDTO> lines = loan.getLines().stream()
                .map(line -> new LoanLineResponseDTO(line.getId(), line.getItem().getId(), line.getQuantityIssued(),
                        line.getReturns().stream().map(this::toReturnResponse).toList()))
                .toList();
        return new LoanResponseDTO(loan.getId(), loan.getIssuedBy().getId(), loan.getBorrower().getId(),
                loan.getIssuedAt(), loan.getDueDate(), loan.getSettledAt(), loan.getStatus(), loan.getRemarks(), lines);
    }

    private LoanReturnResponseDTO toReturnResponse(LoanReturn loanReturn) {
        return new LoanReturnResponseDTO(loanReturn.getId(), loanReturn.getLoanLine().getId(), loanReturn.getQuantity(),
                loanReturn.getReturnCondition(), loanReturn.getReturnedAt(), loanReturn.getReceivedBy().getId(),
                loanReturn.getComment());
    }
}