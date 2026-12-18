package pl.edu.pwr.magazynownik_api.loans;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import pl.edu.pwr.magazynownik_api.enums.ReturnCondition;
import pl.edu.pwr.magazynownik_api.users.AppUser;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Entity
@Table(name = "loan_returns")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class LoanReturn {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "loan_line_id", nullable = false)
    private LoanLine loanLine;

    @NotNull
    @DecimalMin(value = "0.000", inclusive = false)
    @Digits(integer = 9, fraction = 3)
    @Column(name = "qty", nullable = false, precision = 12, scale = 3)
    private BigDecimal quantity;

    @NotNull
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @ColumnDefault("'ok'")
    @Column(name = "condition", nullable = false)
    private ReturnCondition returnCondition;

    @NotNull
    @ColumnDefault("now()")
    @Column(name = "returned_at", nullable = false)
    private Instant returnedAt;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "received_by_id", nullable = false)
    private AppUser receivedBy;

    @Column(name = "comment", columnDefinition = "text")
    private String comment;
}