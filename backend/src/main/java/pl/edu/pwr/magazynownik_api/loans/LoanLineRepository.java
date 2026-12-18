package pl.edu.pwr.magazynownik_api.loans;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LoanLineRepository extends JpaRepository<LoanLine, Integer> {
}