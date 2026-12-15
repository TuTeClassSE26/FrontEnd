import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChangeStudentClassModal } from "@/features/classes/components/students/ChangeStudentClassModal";
import type { TeacherOwnedClass } from "@/features/classes/types/class.types";
import type { TeacherStudentRow } from "@/features/classes/types/classStudent.types";

const ownedClass = (classId: string, className: string, subjectId: string, gradeLevel: string): TeacherOwnedClass => ({
  classId, className, subjectId, gradeLevel,
  studentCount: 0, imageUrl: null, status: "Active", tone: "blue",
});

const renderModal = (target: TeacherOwnedClass) => render(
  <ChangeStudentClassModal
    student={{ studentId: "s1", fullName: "Minh Anh", email: "a@test.com" } as TeacherStudentRow}
    currentClassId="a"
    currentClassName="9A1"
    classes={[ownedClass("a", "9A1", "math", "9"), target]}
    isSubmitting={false}
    error={null}
    onClose={vi.fn()}
    onSubmit={vi.fn()}
  />,
);

const warning = "Chỉ có thể chuyển học viên giữa các lớp cùng môn học và cùng khối lớp.";

describe("ChangeStudentClassModal", () => {
  it("accepts a class with the same subject and grade whatever its name is", () => {
    renderModal(ownedClass("b", "9A2", "math", "9"));
    expect(screen.queryByText(warning)).not.toBeInTheDocument();
  });

  it.each([["literature", "9"], ["math", "8"]])("rejects subject %s grade %s", (subjectId, gradeLevel) => {
    renderModal(ownedClass("b", "9A1 tối", subjectId, gradeLevel));
    expect(screen.getByText(warning)).toBeInTheDocument();
  });
});
