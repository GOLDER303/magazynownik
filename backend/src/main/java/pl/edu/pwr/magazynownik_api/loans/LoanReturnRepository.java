package pl.edu.pwr.magazynownik_api.loans;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LoanReturnRepository extends JpaRepository<LoanReturn, Integer> {
}