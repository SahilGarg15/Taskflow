package com.taskflowlite;

import java.beans.Introspector;
import java.beans.IntrospectionException;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;

import com.taskflowlite.dto.UserSearchResponse;
import com.taskflowlite.exception.ApiExceptionHandler;

import static org.assertj.core.api.Assertions.assertThat;

class ApiContractProtectionTests {

    @Test
    void userSearchResponseExposesOnlyIdAndName() throws IntrospectionException {
        Set<String> properties = Arrays.stream(
                        Introspector.getBeanInfo(UserSearchResponse.class)
                                .getPropertyDescriptors())
                .map(descriptor -> descriptor.getName())
                .collect(Collectors.toSet());

        assertThat(properties).contains("id", "name").doesNotContain("email");
    }

    @Test
    void dataIntegrityViolationsReturnConflictInsteadOfServerError() {
        var response = new ApiExceptionHandler().handleDataIntegrityViolation(
                new DataIntegrityViolationException("constraint details"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(response.getBody())
                .containsEntry("error", "The request conflicts with existing data");
    }
}
