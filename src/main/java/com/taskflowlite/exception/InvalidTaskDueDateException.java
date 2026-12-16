package com.taskflowlite.exception;

public class InvalidTaskDueDateException extends RuntimeException {

    public InvalidTaskDueDateException(String message) {
        super(message);
    }
}
