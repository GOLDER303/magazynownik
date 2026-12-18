package pl.edu.pwr.magazynownik_api.loans;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import pl.edu.pwr.magazynownik_api.items.Item;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Getter
@Entity
@Table(name = "loan_lines")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class LoanLine {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "loan_id", nullable = false)
    private Loan loan;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id", nullable = false)
    private Item item;

    @NotNull
    @DecimalMin(value = "0.000", inclusive = false)
    @Digits(integer = 9, fraction = 3)
    @Column(name = "qty_issued", nullable = false, precision = 12, scale = 3)
    private BigDecimal quantityIssued;

    @OneToMany(mappedBy = "loanLine", fetch = FetchType.LAZY)
    private List<LoanReturn> returns = new ArrayList<>();
}