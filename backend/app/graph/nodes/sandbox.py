import ast
import sys
import subprocess
from app.graph.state import TutorState

# โมดูลที่อันตรายต่อระบบเซิร์ฟเวอร์ ไม่อนุญาตให้ใช้งานใน Sandbox เด็ดขาด
DANGEROUS_MODULES = {
    "os", "subprocess", "shutil", "socket", "pty", "commands",
    "multiprocessing", "threading", "ctypes", "importlib", "gc",
    "posix", "nt", "signal", "inspect", "_thread"
}

# ไลบรารีภายนอกยอดนิยมที่ไม่อนุญาตตามข้อกำหนดโปรเจกต์
POPULAR_EXTERNAL_LIBS = {
    "pandas", "numpy", "scipy", "matplotlib", "seaborn", "sklearn",
    "requests", "urllib3", "bs4", "flask", "fastapi", "django",
    "torch", "tensorflow", "cv2", "PIL", "sqlalchemy", "prisma"
}

# รายชื่อ Standard Library ที่มีใน Python (Python 3.10+)
STDLIB_MODULES = getattr(sys, "stdlib_module_names", set())

def validate_code_security(code: str) -> str | None:
    """
    ตรวจสอบความปลอดภัยของโค้ดด้วย AST Analysis:
    - อนุญาตเฉพาะ Python Standard Library
    - บล็อกโมดูลอันตราย และแพ็กเกจภายนอก เช่น pandas, numpy
    - บล็อกคำสั่งเปิดไฟล์ และ eval/exec
    """
    try:
        tree = ast.parse(code)
    except SyntaxError:
        # หากโค้ดมี Syntax Error ให้ปล่อยผ่านไปให้ Python interpreter รายงาน error ตามปกติ
        return None

    for node in ast.walk(tree):
        # 1. ตรวจสอบคำสั่ง import (เช่น import pandas, import os)
        if isinstance(node, ast.Import):
            for alias in node.names:
                root_pkg = alias.name.split(".")[0]
                if root_pkg in DANGEROUS_MODULES:
                    return f"🚫 ไม่อนุญาตให้ import '{root_pkg}': เพื่อความปลอดภัยของระบบ Sandbox"
                if root_pkg in POPULAR_EXTERNAL_LIBS:
                    return f"⚠️ ไม่อนุญาตให้ใช้ไลบรารีภายนอก '{root_pkg}': ระบบ PyTutor เน้นฝึกตรรกะด้วย Python Standard Library เท่านั้น (เช่น math, random, datetime, collections)"
                if STDLIB_MODULES and root_pkg not in STDLIB_MODULES:
                    return f"⚠️ ไม่พบโมดูล '{root_pkg}' ใน Python Standard Library: กรุณาใช้เฉพาะไลบรารีมาตรฐาน"

        # 2. ตรวจสอบคำสั่ง from ... import ... (เช่น from os import system)
        elif isinstance(node, ast.ImportFrom):
            if node.module:
                root_pkg = node.module.split(".")[0]
                if root_pkg in DANGEROUS_MODULES:
                    return f"🚫 ไม่อนุญาตให้ import จาก '{root_pkg}': เพื่อความปลอดภัยของระบบ Sandbox"
                if root_pkg in POPULAR_EXTERNAL_LIBS:
                    return f"⚠️ ไม่อนุญาตให้ใช้ไลบรารีภายนอก '{root_pkg}': ระบบ PyTutor เน้นฝึกตรรกะด้วย Python Standard Library เท่านั้น"
                if STDLIB_MODULES and root_pkg not in STDLIB_MODULES:
                    return f"⚠️ ไม่พบโมดูล '{root_pkg}' ใน Python Standard Library: กรุณาใช้เฉพาะไลบรารีมาตรฐาน"

        # 3. ตรวจสอบฟังก์ชันอันตราย เช่น eval(), exec(), open(), __import__()
        elif isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name):
                func_name = node.func.id
                if func_name in {"eval", "exec", "__import__"}:
                    return f"🚫 ไม่อนุญาตให้ใช้งานฟังก์ชัน '{func_name}()' ภายใน Sandbox"
                if func_name in {"open"}:
                    return "🚫 ไม่อนุญาตให้เปิด/แก้ไขไฟล์ (open) ใน Sandbox"

    return None

def sandbox_node(state: TutorState):
    code = state.get("user_code", "")
    
    if not code.strip():
        return {"execution_results": "⚠️ ไม่มีโค้ดสำหรับรัน กรุณาพิมพ์โค้ดก่อนกด Run Code"}

    # ตรวจสอบความปลอดภัยเบื้องต้น
    security_error = validate_code_security(code)
    if security_error:
        return {"execution_results": security_error}

    try:
        # ใช้แฟล็ก -I (Isolated mode) เพื่อไม่ให้โหลดโมดูลหรือ path นอก Sandbox
        result = subprocess.run(
            ["python", "-I", "-c", code],
            capture_output=True,
            text=True,
            timeout=5
        )
        
        stdout = result.stdout or ""
        stderr = result.stderr or ""
        
        output = stdout if result.returncode == 0 else (stderr if stderr else stdout)
        
        # จำกัดความยาวผลลัพธ์ไม่ให้เกิน 5,000 ตัวอักษร เพื่อป้องกันบัฟเฟอร์ล้น
        if len(output) > 5000:
            output = output[:5000] + "\n... [ผลลัพธ์ยาวเกินกำหนด ตัดทอนเพื่อความปลอดภัย]"
            
        if not output.strip() and result.returncode == 0:
            output = "✅ โค้ดทำงานสำเร็จ (ไม่มีการแสดงผล print)"
            
    except subprocess.TimeoutExpired:
        output = "⏱️ Error: Timeout (ใช้เวลาทำงานนานเกิน 5 วินาที อาจเกิด Infinite Loop เช่น while True ที่ไม่มีเงื่อนไขหลุด)"
    except Exception as e:
        output = f"Error: {str(e)}"

    return {"execution_results": output}