package com.travvy.repo;

import com.travvy.domain.FareRule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FareRuleRepository extends JpaRepository<FareRule, Long> {
    List<FareRule> findByCityIgnoreCaseAndActiveTrue(String city);
    List<FareRule> findAllByOrderByCityAscIdAsc();
}
