import subprocess
from pathlib import Path

LANGUAGE_IMAGES = {
    "python": "ai-code-python",
    "c++": "ai-code-cpp",
}

def execute_code(language: str, code: str, input_data: str, timeout: int = 5):
    language = language.lower()

    # Check if language is supported
    if language not in LANGUAGE_IMAGES:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Language not supported"
        }

    image = LANGUAGE_IMAGES[language]

    execution_request = (code.rstrip() + "\n---INPUT---\n" + input_data.strip() + "\n")

    print("EXECUTION REQUEST:")
    print(repr(execution_request))

    try:
        result = subprocess.run(
            ["docker", "run", "--rm", "-i", image],
            input=execution_request.encode("utf-8"),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=timeout + 2
        )

        print("RETURN CODE:", result.returncode)
        print("STDOUT:", repr(result.stdout))
        print("STDERR:", repr(result.stderr))

        return {
            "success": result.returncode == 0,
            "stdout": result.stdout.decode("utf-8").strip(),
            "stderr": result.stderr.decode("utf-8").strip()
        }

    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Time Limit Exceeded"
        }
        
# Driver files for function-based problems
DRIVER_DIR = Path(__file__).parent / "drivers"

FUNCTION_DRIVERS = {
    ("twoSum", "python"): "two_sum_python.txt",
    ("twoSum", "c++"): "two_sum_cpp.txt",
    ("addTwoNumbers", "python"): "add_two_numbers_python.txt",
    ("addTwoNumbers", "c++"): "add_two_numbers_cpp.txt",
    ("isValid", "python"): "valid_parentheses_python.txt",
    ("isValid", "c++"): "valid_parentheses_cpp.txt",
    ("postorderTraversal", "python"): "binary_tree_postorder_python.txt",
    ("postorderTraversal", "c++"): "binary_tree_postorder_cpp.txt",
}

def execute_function_code(language: str, code: str, input_data: str, function_name: str, timeout: int = 5):
    language = language.strip().lower()
    driver_name = FUNCTION_DRIVERS.get((function_name, language))

    if not driver_name:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Function or language not supported"
        }

    driver_path = DRIVER_DIR / driver_name

    if not driver_path.exists():
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Driver file not found: {driver_name}"
        }

    try:
        with open(driver_path, "r", encoding="utf-8") as file:
            driver_code = file.read()

        # Combine user's solution with the generated driver
        combined_code = (code.rstrip() + "\n\n" + driver_code)

        return execute_code(language, combined_code, input_data, timeout)

    except OSError as error:
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Could not load driver: {str(error)}"
        }