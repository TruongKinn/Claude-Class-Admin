package vn.truongkinn.classadmin.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "submissions")
public class Submission extends TenantEntity {
  @Column(name = "homework_id")
  private UUID homeworkId;

  @Column(name = "student_id")
  private UUID studentId;

  @Column(name = "answer")
  private String answer = "";

  @Column(name = "score")
  private Integer score;

  public UUID getHomeworkId() {
    return homeworkId;
  }

  public void setHomeworkId(UUID homeworkId) {
    this.homeworkId = homeworkId;
  }

  public UUID getStudentId() {
    return studentId;
  }

  public void setStudentId(UUID studentId) {
    this.studentId = studentId;
  }

  public String getAnswer() {
    return answer;
  }

  public void setAnswer(String answer) {
    this.answer = answer;
  }

  public Integer getScore() {
    return score;
  }

  public void setScore(Integer score) {
    this.score = score;
  }
}
