/**
 * LaTeX/KaTeX command catalog (with argument hints and documentation),
 * macro/environment/counter/preamble compiler, and floating editor syntax highlighter.
 */

import { escapeHtml } from '../../../shared/thymer-ui/index.js';

export const DEFAULT_SETTINGS = {
	showAutocompleteDocs: true,
	showInputHints: true,
	macros: {},
	environments: [],
	counters: [],
	customPreamble: ''
};

/**
 * Full LaTeX command catalog supported by KaTeX.
 * Each entry has: cmd, args (input hint), insert, cursor, cat, doc, ex (KaTeX preview).
 */
export const LATEX_CATALOG = [
	// --- Fractions & Binomials ---
	{ cmd: '\\frac', args: '{num}{den}', insert: '\\frac{}{}', cursor: 6, cat: 'Fraction', doc: 'Standard fraction with numerator and denominator.', ex: '\\frac{a}{b}' },
	{ cmd: '\\dfrac', args: '{num}{den}', insert: '\\dfrac{}{}', cursor: 7, cat: 'Fraction', doc: 'Display-style large fraction even inside inline math.', ex: '\\dfrac{a}{b}' },
	{ cmd: '\\tfrac', args: '{num}{den}', insert: '\\tfrac{}{}', cursor: 7, cat: 'Fraction', doc: 'Compact text-style fraction.', ex: '\\tfrac{a}{b}' },
	{ cmd: '\\cfrac', args: '{num}{den}', insert: '\\cfrac{}{}', cursor: 7, cat: 'Fraction', doc: 'Continued fraction without shrinking nested levels.', ex: '\\cfrac{1}{1+\\cfrac{1}{x}}' },
	{ cmd: '\\binom', args: '{n}{k}', insert: '\\binom{}{}', cursor: 7, cat: 'Fraction', doc: 'Binomial coefficient (n choose k).', ex: '\\binom{n}{k}' },
	{ cmd: '\\dbinom', args: '{n}{k}', insert: '\\dbinom{}{}', cursor: 8, cat: 'Fraction', doc: 'Display-style binomial coefficient.', ex: '\\dbinom{n}{k}' },
	{ cmd: '\\tbinom', args: '{n}{k}', insert: '\\tbinom{}{}', cursor: 8, cat: 'Fraction', doc: 'Compact text-style binomial coefficient.', ex: '\\tbinom{n}{k}' },

	// --- Roots ---
	{ cmd: '\\sqrt', args: '[n]{x}', insert: '\\sqrt{}', cursor: 6, cat: 'Root', doc: 'Square root or n-th root when optional [n] is provided.', ex: '\\sqrt{x^2+1}' },
	{ cmd: '\\sqrt[]', args: '[n]{x}', insert: '\\sqrt[]{}', cursor: 6, cat: 'Root', doc: 'Explicit n-th root with index argument.', ex: '\\sqrt[3]{x}' },

	// --- Styles & Sizes ---
	{ cmd: '\\displaystyle', args: '', insert: '\\displaystyle ', cursor: 14, cat: 'Style', doc: 'Renders following math in full display size (tall integrals, limits above/below).', ex: '\\displaystyle \\sum_{i=1}^n i' },
	{ cmd: '\\textstyle', args: '', insert: '\\textstyle ', cursor: 11, cat: 'Style', doc: 'Compact inline math style.', ex: '\\textstyle \\sum_{i=1}^n i' },
	{ cmd: '\\scriptstyle', args: '', insert: '\\scriptstyle ', cursor: 13, cat: 'Style', doc: 'Subscript/superscript size style.', ex: '\\scriptstyle x+y' },
	{ cmd: '\\scriptscriptstyle', args: '', insert: '\\scriptscriptstyle ', cursor: 19, cat: 'Style', doc: 'Smallest nested script size.', ex: '\\scriptscriptstyle x' },
	{ cmd: '\\limits', args: '', insert: '\\limits', cursor: 7, cat: 'Style', doc: 'Forces limits above and below an operator.', ex: '\\sum\\limits_{i=1}^n' },
	{ cmd: '\\nolimits', args: '', insert: '\\nolimits', cursor: 9, cat: 'Style', doc: 'Places limits to the side of an operator.', ex: '\\sum\\nolimits_{i=1}^n' },
	{ cmd: '\\tiny', args: '', insert: '\\tiny ', cursor: 6, cat: 'Size', doc: 'Tiny font size.', ex: '\\tiny x' },
	{ cmd: '\\scriptsize', args: '', insert: '\\scriptsize ', cursor: 12, cat: 'Size', doc: 'Script font size.', ex: '\\scriptsize x' },
	{ cmd: '\\small', args: '', insert: '\\small ', cursor: 7, cat: 'Size', doc: 'Small font size.', ex: '\\small x' },
	{ cmd: '\\normalsize', args: '', insert: '\\normalsize ', cursor: 12, cat: 'Size', doc: 'Normal font size.', ex: '\\normalsize x' },
	{ cmd: '\\large', args: '', insert: '\\large ', cursor: 7, cat: 'Size', doc: 'Large font size.', ex: '\\large x' },
	{ cmd: '\\Large', args: '', insert: '\\Large ', cursor: 7, cat: 'Size', doc: 'Larger font size.', ex: '\\Large x' },
	{ cmd: '\\LARGE', args: '', insert: '\\LARGE ', cursor: 7, cat: 'Size', doc: 'Very large font size.', ex: '\\LARGE x' },
	{ cmd: '\\huge', args: '', insert: '\\huge ', cursor: 6, cat: 'Size', doc: 'Huge font size.', ex: '\\huge x' },
	{ cmd: '\\Huge', args: '', insert: '\\Huge ', cursor: 6, cat: 'Size', doc: 'Largest font size.', ex: '\\Huge x' },

	// --- Big Operators & Calculus ---
	{ cmd: '\\sum', args: '_{lower}^{upper}', insert: '\\sum_{}^{}', cursor: 6, cat: 'Calculus', doc: 'Summation operator with lower and upper bounds.', ex: '\\sum_{k=1}^{n} k' },
	{ cmd: '\\prod', args: '_{lower}^{upper}', insert: '\\prod_{}^{}', cursor: 7, cat: 'Calculus', doc: 'Product operator with bounds.', ex: '\\prod_{i=1}^{n} x_i' },
	{ cmd: '\\coprod', args: '_{lower}^{upper}', insert: '\\coprod_{}^{}', cursor: 9, cat: 'Calculus', doc: 'Coproduct operator.', ex: '\\coprod_{i} A_i' },
	{ cmd: '\\int', args: '_{a}^{b}', insert: '\\int_{}^{}', cursor: 6, cat: 'Calculus', doc: 'Definite or indefinite integral.', ex: '\\int_0^\\infty e^{-x}\\,dx' },
	{ cmd: '\\iint', args: '_{D}', insert: '\\iint_{}', cursor: 7, cat: 'Calculus', doc: 'Double integral.', ex: '\\iint_D f\\,dA' },
	{ cmd: '\\iiint', args: '_{V}', insert: '\\iiint_{}', cursor: 8, cat: 'Calculus', doc: 'Triple integral.', ex: '\\iiint_V \\rho\\,dV' },
	{ cmd: '\\oint', args: '_{C}', insert: '\\oint_{}', cursor: 7, cat: 'Calculus', doc: 'Contour / closed-loop integral.', ex: '\\oint_C \\vec{F}\\cdot d\\vec{r}' },
	{ cmd: '\\oiint', args: '_{S}', insert: '\\oiint_{}', cursor: 8, cat: 'Calculus', doc: 'Closed surface integral.', ex: '\\oiint_S \\vec{E}\\cdot d\\vec{A}' },
	{ cmd: '\\bigcup', args: '_{i}^{n}', insert: '\\bigcup_{}^{}', cursor: 9, cat: 'Calculus', doc: 'Indexed union over a family of sets.', ex: '\\bigcup_{i=1}^n A_i' },
	{ cmd: '\\bigcap', args: '_{i}^{n}', insert: '\\bigcap_{}^{}', cursor: 9, cat: 'Calculus', doc: 'Indexed intersection over a family of sets.', ex: '\\bigcap_{i=1}^n A_i' },
	{ cmd: '\\bigoplus', args: '_{i}', insert: '\\bigoplus_{}', cursor: 11, cat: 'Calculus', doc: 'Indexed direct sum.', ex: '\\bigoplus_{i} V_i' },
	{ cmd: '\\bigotimes', args: '_{i}', insert: '\\bigotimes_{}', cursor: 12, cat: 'Calculus', doc: 'Indexed tensor product.', ex: '\\bigotimes_{i} V_i' },
	{ cmd: '\\bigvee', args: '_{i}', insert: '\\bigvee_{}', cursor: 9, cat: 'Calculus', doc: 'Indexed logical OR / join.', ex: '\\bigvee_{i=1}^n P_i' },
	{ cmd: '\\bigwedge', args: '_{i}', insert: '\\bigwedge_{}', cursor: 11, cat: 'Calculus', doc: 'Indexed logical AND / meet.', ex: '\\bigwedge_{i=1}^n P_i' },
	{ cmd: '\\lim', args: '_{x \\to a}', insert: '\\lim_{ \\to }', cursor: 6, cat: 'Calculus', doc: 'Limit as variable approaches a target.', ex: '\\lim_{x \\to 0} \\frac{\\sin x}{x}' },
	{ cmd: '\\limsup', args: '_{n \\to \\infty}', insert: '\\limsup_{}', cursor: 9, cat: 'Calculus', doc: 'Limit superior.', ex: '\\limsup_{n\\to\\infty} a_n' },
	{ cmd: '\\liminf', args: '_{n \\to \\infty}', insert: '\\liminf_{}', cursor: 9, cat: 'Calculus', doc: 'Limit inferior.', ex: '\\liminf_{n\\to\\infty} a_n' },
	{ cmd: '\\sup', args: '', insert: '\\sup', cursor: 4, cat: 'Calculus', doc: 'Supremum (least upper bound).', ex: '\\sup S' },
	{ cmd: '\\inf', args: '', insert: '\\inf', cursor: 4, cat: 'Calculus', doc: 'Infimum (greatest lower bound).', ex: '\\inf S' },
	{ cmd: '\\max', args: '', insert: '\\max', cursor: 4, cat: 'Calculus', doc: 'Maximum operator.', ex: '\\max(a,b)' },
	{ cmd: '\\min', args: '', insert: '\\min', cursor: 4, cat: 'Calculus', doc: 'Minimum operator.', ex: '\\min(a,b)' },
	{ cmd: '\\partial', args: '', insert: '\\partial', cursor: 8, cat: 'Calculus', doc: 'Partial derivative symbol.', ex: '\\frac{\\partial f}{\\partial x}' },
	{ cmd: '\\nabla', args: '', insert: '\\nabla', cursor: 6, cat: 'Calculus', doc: 'Gradient / del / nabla operator.', ex: '\\nabla f' },
	{ cmd: '\\infty', args: '', insert: '\\infty', cursor: 6, cat: 'Calculus', doc: 'Infinity symbol.', ex: '\\infty' },

	// --- Functions & Trigonometry ---
	{ cmd: '\\sin', args: '', insert: '\\sin', cursor: 4, cat: 'Function', doc: 'Sine function.', ex: '\\sin(\\theta)' },
	{ cmd: '\\cos', args: '', insert: '\\cos', cursor: 4, cat: 'Function', doc: 'Cosine function.', ex: '\\cos(\\theta)' },
	{ cmd: '\\tan', args: '', insert: '\\tan', cursor: 4, cat: 'Function', doc: 'Tangent function.', ex: '\\tan(\\theta)' },
	{ cmd: '\\cot', args: '', insert: '\\cot', cursor: 4, cat: 'Function', doc: 'Cotangent function.', ex: '\\cot(\\theta)' },
	{ cmd: '\\sec', args: '', insert: '\\sec', cursor: 4, cat: 'Function', doc: 'Secant function.', ex: '\\sec(\\theta)' },
	{ cmd: '\\csc', args: '', insert: '\\csc', cursor: 4, cat: 'Function', doc: 'Cosecant function.', ex: '\\csc(\\theta)' },
	{ cmd: '\\arcsin', args: '', insert: '\\arcsin', cursor: 7, cat: 'Function', doc: 'Inverse sine.', ex: '\\arcsin(x)' },
	{ cmd: '\\arccos', args: '', insert: '\\arccos', cursor: 7, cat: 'Function', doc: 'Inverse cosine.', ex: '\\arccos(x)' },
	{ cmd: '\\arctan', args: '', insert: '\\arctan', cursor: 7, cat: 'Function', doc: 'Inverse tangent.', ex: '\\arctan(x)' },
	{ cmd: '\\sinh', args: '', insert: '\\sinh', cursor: 5, cat: 'Function', doc: 'Hyperbolic sine.', ex: '\\sinh(x)' },
	{ cmd: '\\cosh', args: '', insert: '\\cosh', cursor: 5, cat: 'Function', doc: 'Hyperbolic cosine.', ex: '\\cosh(x)' },
	{ cmd: '\\tanh', args: '', insert: '\\tanh', cursor: 5, cat: 'Function', doc: 'Hyperbolic tangent.', ex: '\\tanh(x)' },
	{ cmd: '\\coth', args: '', insert: '\\coth', cursor: 5, cat: 'Function', doc: 'Hyperbolic cotangent.', ex: '\\coth(x)' },
	{ cmd: '\\log', args: '_{base}', insert: '\\log', cursor: 4, cat: 'Function', doc: 'Logarithm.', ex: '\\log_2(n)' },
	{ cmd: '\\ln', args: '', insert: '\\ln', cursor: 3, cat: 'Function', doc: 'Natural logarithm.', ex: '\\ln(x)' },
	{ cmd: '\\lg', args: '', insert: '\\lg', cursor: 3, cat: 'Function', doc: 'Base-10 / base-2 logarithm.', ex: '\\lg(n)' },
	{ cmd: '\\exp', args: '', insert: '\\exp', cursor: 4, cat: 'Function', doc: 'Exponential function.', ex: '\\exp(x)' },
	{ cmd: '\\arg', args: '', insert: '\\arg', cursor: 4, cat: 'Function', doc: 'Complex argument.', ex: '\\arg(z)' },
	{ cmd: '\\det', args: '', insert: '\\det', cursor: 4, cat: 'Function', doc: 'Determinant of a matrix.', ex: '\\det(A)' },
	{ cmd: '\\dim', args: '', insert: '\\dim', cursor: 4, cat: 'Function', doc: 'Dimension of a space.', ex: '\\dim(V)' },
	{ cmd: '\\gcd', args: '', insert: '\\gcd', cursor: 4, cat: 'Function', doc: 'Greatest common divisor.', ex: '\\gcd(a,b)' },
	{ cmd: '\\hom', args: '', insert: '\\hom', cursor: 4, cat: 'Function', doc: 'Homomorphism set.', ex: '\\hom(A,B)' },
	{ cmd: '\\ker', args: '', insert: '\\ker', cursor: 4, cat: 'Function', doc: 'Kernel of a linear map.', ex: '\\ker(T)' },
	{ cmd: '\\deg', args: '', insert: '\\deg', cursor: 4, cat: 'Function', doc: 'Degree of a polynomial.', ex: '\\deg(p)' },
	{ cmd: '\\Pr', args: '', insert: '\\Pr', cursor: 3, cat: 'Function', doc: 'Probability operator.', ex: '\\Pr(X=k)' },
	{ cmd: '\\operatorname', args: '{name}', insert: '\\operatorname{}', cursor: 14, cat: 'Function', doc: 'Defines an upright math operator name.', ex: '\\operatorname{Tr}(A)' },

	// --- Greek Letters (Lowercase) ---
	{ cmd: '\\alpha', args: '', insert: '\\alpha', cursor: 6, cat: 'Greek', doc: 'Greek lowercase alpha.', ex: '\\alpha' },
	{ cmd: '\\beta', args: '', insert: '\\beta', cursor: 5, cat: 'Greek', doc: 'Greek lowercase beta.', ex: '\\beta' },
	{ cmd: '\\gamma', args: '', insert: '\\gamma', cursor: 6, cat: 'Greek', doc: 'Greek lowercase gamma.', ex: '\\gamma' },
	{ cmd: '\\delta', args: '', insert: '\\delta', cursor: 6, cat: 'Greek', doc: 'Greek lowercase delta.', ex: '\\delta' },
	{ cmd: '\\epsilon', args: '', insert: '\\epsilon', cursor: 8, cat: 'Greek', doc: 'Greek lowercase epsilon.', ex: '\\epsilon' },
	{ cmd: '\\varepsilon', args: '', insert: '\\varepsilon', cursor: 11, cat: 'Greek', doc: 'Variant lowercase epsilon.', ex: '\\varepsilon' },
	{ cmd: '\\zeta', args: '', insert: '\\zeta', cursor: 5, cat: 'Greek', doc: 'Greek lowercase zeta.', ex: '\\zeta' },
	{ cmd: '\\eta', args: '', insert: '\\eta', cursor: 4, cat: 'Greek', doc: 'Greek lowercase eta.', ex: '\\eta' },
	{ cmd: '\\theta', args: '', insert: '\\theta', cursor: 6, cat: 'Greek', doc: 'Greek lowercase theta.', ex: '\\theta' },
	{ cmd: '\\vartheta', args: '', insert: '\\vartheta', cursor: 9, cat: 'Greek', doc: 'Variant lowercase theta.', ex: '\\vartheta' },
	{ cmd: '\\iota', args: '', insert: '\\iota', cursor: 5, cat: 'Greek', doc: 'Greek lowercase iota.', ex: '\\iota' },
	{ cmd: '\\kappa', args: '', insert: '\\kappa', cursor: 6, cat: 'Greek', doc: 'Greek lowercase kappa.', ex: '\\kappa' },
	{ cmd: '\\lambda', args: '', insert: '\\lambda', cursor: 7, cat: 'Greek', doc: 'Greek lowercase lambda.', ex: '\\lambda' },
	{ cmd: '\\mu', args: '', insert: '\\mu', cursor: 3, cat: 'Greek', doc: 'Greek lowercase mu.', ex: '\\mu' },
	{ cmd: '\\nu', args: '', insert: '\\nu', cursor: 3, cat: 'Greek', doc: 'Greek lowercase nu.', ex: '\\nu' },
	{ cmd: '\\xi', args: '', insert: '\\xi', cursor: 3, cat: 'Greek', doc: 'Greek lowercase xi.', ex: '\\xi' },
	{ cmd: '\\pi', args: '', insert: '\\pi', cursor: 3, cat: 'Greek', doc: 'Greek lowercase pi.', ex: '\\pi' },
	{ cmd: '\\varpi', args: '', insert: '\\varpi', cursor: 6, cat: 'Greek', doc: 'Variant lowercase pi.', ex: '\\varpi' },
	{ cmd: '\\rho', args: '', insert: '\\rho', cursor: 4, cat: 'Greek', doc: 'Greek lowercase rho.', ex: '\\rho' },
	{ cmd: '\\varrho', args: '', insert: '\\varrho', cursor: 7, cat: 'Greek', doc: 'Variant lowercase rho.', ex: '\\varrho' },
	{ cmd: '\\sigma', args: '', insert: '\\sigma', cursor: 6, cat: 'Greek', doc: 'Greek lowercase sigma.', ex: '\\sigma' },
	{ cmd: '\\varsigma', args: '', insert: '\\varsigma', cursor: 9, cat: 'Greek', doc: 'Final-form lowercase sigma.', ex: '\\varsigma' },
	{ cmd: '\\tau', args: '', insert: '\\tau', cursor: 4, cat: 'Greek', doc: 'Greek lowercase tau.', ex: '\\tau' },
	{ cmd: '\\upsilon', args: '', insert: '\\upsilon', cursor: 8, cat: 'Greek', doc: 'Greek lowercase upsilon.', ex: '\\upsilon' },
	{ cmd: '\\phi', args: '', insert: '\\phi', cursor: 4, cat: 'Greek', doc: 'Greek lowercase phi.', ex: '\\phi' },
	{ cmd: '\\varphi', args: '', insert: '\\varphi', cursor: 7, cat: 'Greek', doc: 'Variant lowercase phi.', ex: '\\varphi' },
	{ cmd: '\\chi', args: '', insert: '\\chi', cursor: 4, cat: 'Greek', doc: 'Greek lowercase chi.', ex: '\\chi' },
	{ cmd: '\\psi', args: '', insert: '\\psi', cursor: 4, cat: 'Greek', doc: 'Greek lowercase psi.', ex: '\\psi' },
	{ cmd: '\\omega', args: '', insert: '\\omega', cursor: 6, cat: 'Greek', doc: 'Greek lowercase omega.', ex: '\\omega' },

	// --- Greek Letters (Uppercase) ---
	{ cmd: '\\Gamma', args: '', insert: '\\Gamma', cursor: 6, cat: 'Greek', doc: 'Greek uppercase Gamma.', ex: '\\Gamma' },
	{ cmd: '\\Delta', args: '', insert: '\\Delta', cursor: 6, cat: 'Greek', doc: 'Greek uppercase Delta.', ex: '\\Delta' },
	{ cmd: '\\Theta', args: '', insert: '\\Theta', cursor: 6, cat: 'Greek', doc: 'Greek uppercase Theta.', ex: '\\Theta' },
	{ cmd: '\\Lambda', args: '', insert: '\\Lambda', cursor: 7, cat: 'Greek', doc: 'Greek uppercase Lambda.', ex: '\\Lambda' },
	{ cmd: '\\Xi', args: '', insert: '\\Xi', cursor: 3, cat: 'Greek', doc: 'Greek uppercase Xi.', ex: '\\Xi' },
	{ cmd: '\\Pi', args: '', insert: '\\Pi', cursor: 3, cat: 'Greek', doc: 'Greek uppercase Pi.', ex: '\\Pi' },
	{ cmd: '\\Sigma', args: '', insert: '\\Sigma', cursor: 6, cat: 'Greek', doc: 'Greek uppercase Sigma.', ex: '\\Sigma' },
	{ cmd: '\\Upsilon', args: '', insert: '\\Upsilon', cursor: 8, cat: 'Greek', doc: 'Greek uppercase Upsilon.', ex: '\\Upsilon' },
	{ cmd: '\\Phi', args: '', insert: '\\Phi', cursor: 4, cat: 'Greek', doc: 'Greek uppercase Phi.', ex: '\\Phi' },
	{ cmd: '\\Psi', args: '', insert: '\\Psi', cursor: 4, cat: 'Greek', doc: 'Greek uppercase Psi.', ex: '\\Psi' },
	{ cmd: '\\Omega', args: '', insert: '\\Omega', cursor: 6, cat: 'Greek', doc: 'Greek uppercase Omega.', ex: '\\Omega' },

	// --- Binary Operators ---
	{ cmd: '\\pm', args: '', insert: '\\pm', cursor: 3, cat: 'Operator', doc: 'Plus-minus sign.', ex: 'a \\pm b' },
	{ cmd: '\\mp', args: '', insert: '\\mp', cursor: 3, cat: 'Operator', doc: 'Minus-plus sign.', ex: 'a \\mp b' },
	{ cmd: '\\times', args: '', insert: '\\times', cursor: 6, cat: 'Operator', doc: 'Multiplication / cross product.', ex: 'a \\times b' },
	{ cmd: '\\div', args: '', insert: '\\div', cursor: 4, cat: 'Operator', doc: 'Division symbol.', ex: 'a \\div b' },
	{ cmd: '\\cdot', args: '', insert: '\\cdot', cursor: 5, cat: 'Operator', doc: 'Centered dot / dot product.', ex: 'a \\cdot b' },
	{ cmd: '\\ast', args: '', insert: '\\ast', cursor: 4, cat: 'Operator', doc: 'Asterisk / convolution.', ex: 'f \\ast g' },
	{ cmd: '\\star', args: '', insert: '\\star', cursor: 5, cat: 'Operator', doc: 'Five-pointed star operator.', ex: 'a \\star b' },
	{ cmd: '\\circ', args: '', insert: '\\circ', cursor: 5, cat: 'Operator', doc: 'Function composition circle.', ex: 'f \\circ g' },
	{ cmd: '\\bullet', args: '', insert: '\\bullet', cursor: 7, cat: 'Operator', doc: 'Bullet operator.', ex: 'a \\bullet b' },
	{ cmd: '\\oplus', args: '', insert: '\\oplus', cursor: 6, cat: 'Operator', doc: 'Direct sum / XOR.', ex: 'A \\oplus B' },
	{ cmd: '\\ominus', args: '', insert: '\\ominus', cursor: 7, cat: 'Operator', doc: 'Circled minus.', ex: 'A \\ominus B' },
	{ cmd: '\\otimes', args: '', insert: '\\otimes', cursor: 7, cat: 'Operator', doc: 'Tensor product.', ex: 'A \\otimes B' },
	{ cmd: '\\oslash', args: '', insert: '\\oslash', cursor: 7, cat: 'Operator', doc: 'Circled slash.', ex: 'A \\oslash B' },
	{ cmd: '\\odot', args: '', insert: '\\odot', cursor: 5, cat: 'Operator', doc: 'Hadamard / elementwise product.', ex: 'A \\odot B' },
	{ cmd: '\\setminus', args: '', insert: '\\setminus', cursor: 9, cat: 'Operator', doc: 'Set difference.', ex: 'A \\setminus B' },
	{ cmd: '\\cup', args: '', insert: '\\cup', cursor: 4, cat: 'Operator', doc: 'Set union.', ex: 'A \\cup B' },
	{ cmd: '\\cap', args: '', insert: '\\cap', cursor: 4, cat: 'Operator', doc: 'Set intersection.', ex: 'A \\cap B' },
	{ cmd: '\\wedge', args: '', insert: '\\wedge', cursor: 6, cat: 'Operator', doc: 'Logical AND / exterior product.', ex: 'p \\wedge q' },
	{ cmd: '\\vee', args: '', insert: '\\vee', cursor: 4, cat: 'Operator', doc: 'Logical OR.', ex: 'p \\vee q' },
	{ cmd: '\\land', args: '', insert: '\\land', cursor: 5, cat: 'Operator', doc: 'Logical conjunction (AND).', ex: 'p \\land q' },
	{ cmd: '\\lor', args: '', insert: '\\lor', cursor: 4, cat: 'Operator', doc: 'Logical disjunction (OR).', ex: 'p \\lor q' },
	{ cmd: '\\bmod', args: '', insert: '\\bmod', cursor: 5, cat: 'Operator', doc: 'Binary modulo operator.', ex: 'a \\bmod n' },
	{ cmd: '\\pmod', args: '{n}', insert: '\\pmod{}', cursor: 6, cat: 'Operator', doc: 'Parenthesized modulo congruence.', ex: 'a \\equiv b \\pmod{n}' },
	{ cmd: '\\dagger', args: '', insert: '\\dagger', cursor: 7, cat: 'Operator', doc: 'Hermitian adjoint / dagger.', ex: 'A^\\dagger' },

	// --- Relations ---
	{ cmd: '\\neq', args: '', insert: '\\neq', cursor: 4, cat: 'Relation', doc: 'Not equal to.', ex: 'a \\neq b' },
	{ cmd: '\\leq', args: '', insert: '\\leq', cursor: 4, cat: 'Relation', doc: 'Less than or equal to.', ex: 'a \\leq b' },
	{ cmd: '\\le', args: '', insert: '\\le', cursor: 3, cat: 'Relation', doc: 'Shorthand for \\leq.', ex: 'a \\le b' },
	{ cmd: '\\geq', args: '', insert: '\\geq', cursor: 4, cat: 'Relation', doc: 'Greater than or equal to.', ex: 'a \\geq b' },
	{ cmd: '\\ge', args: '', insert: '\\ge', cursor: 3, cat: 'Relation', doc: 'Shorthand for \\geq.', ex: 'a \\ge b' },
	{ cmd: '\\ll', args: '', insert: '\\ll', cursor: 3, cat: 'Relation', doc: 'Much less than.', ex: 'a \\ll b' },
	{ cmd: '\\gg', args: '', insert: '\\gg', cursor: 3, cat: 'Relation', doc: 'Much greater than.', ex: 'a \\gg b' },
	{ cmd: '\\approx', args: '', insert: '\\approx', cursor: 7, cat: 'Relation', doc: 'Approximately equal to.', ex: '\\pi \\approx 3.14' },
	{ cmd: '\\sim', args: '', insert: '\\sim', cursor: 4, cat: 'Relation', doc: 'Similar to / distributed as.', ex: 'X \\sim \\mathcal{N}(0,1)' },
	{ cmd: '\\simeq', args: '', insert: '\\simeq', cursor: 6, cat: 'Relation', doc: 'Asymptotically equal / isomorphic.', ex: 'A \\simeq B' },
	{ cmd: '\\cong', args: '', insert: '\\cong', cursor: 5, cat: 'Relation', doc: 'Congruent / isomorphic to.', ex: 'G \\cong H' },
	{ cmd: '\\equiv', args: '', insert: '\\equiv', cursor: 6, cat: 'Relation', doc: 'Identically equal / congruent.', ex: 'a \\equiv b' },
	{ cmd: '\\propto', args: '', insert: '\\propto', cursor: 7, cat: 'Relation', doc: 'Proportional to.', ex: 'F \\propto a' },
	{ cmd: '\\coloneqq', args: '', insert: '\\coloneqq', cursor: 9, cat: 'Relation', doc: 'Defined as (:=).', ex: 'f(x) \\coloneqq x^2' },
	{ cmd: '\\doteq', args: '', insert: '\\doteq', cursor: 6, cat: 'Relation', doc: 'Approaches the limit / dot equal.', ex: 'a \\doteq b' },
	{ cmd: '\\in', args: '', insert: '\\in', cursor: 3, cat: 'Relation', doc: 'Element of a set.', ex: 'x \\in \\mathbb{R}' },
	{ cmd: '\\notin', args: '', insert: '\\notin', cursor: 6, cat: 'Relation', doc: 'Not an element of a set.', ex: 'x \\notin S' },
	{ cmd: '\\ni', args: '', insert: '\\ni', cursor: 3, cat: 'Relation', doc: 'Contains as member.', ex: 'S \\ni x' },
	{ cmd: '\\subset', args: '', insert: '\\subset', cursor: 7, cat: 'Relation', doc: 'Proper subset.', ex: 'A \\subset B' },
	{ cmd: '\\subseteq', args: '', insert: '\\subseteq', cursor: 9, cat: 'Relation', doc: 'Subset or equal.', ex: 'A \\subseteq B' },
	{ cmd: '\\supset', args: '', insert: '\\supset', cursor: 7, cat: 'Relation', doc: 'Superset.', ex: 'A \\supset B' },
	{ cmd: '\\supseteq', args: '', insert: '\\supseteq', cursor: 9, cat: 'Relation', doc: 'Superset or equal.', ex: 'A \\supseteq B' },
	{ cmd: '\\subsetneq', args: '', insert: '\\subsetneq', cursor: 10, cat: 'Relation', doc: 'Strictly proper subset.', ex: 'A \\subsetneq B' },
	{ cmd: '\\perp', args: '', insert: '\\perp', cursor: 5, cat: 'Relation', doc: 'Perpendicular / orthogonal.', ex: 'u \\perp v' },
	{ cmd: '\\parallel', args: '', insert: '\\parallel', cursor: 9, cat: 'Relation', doc: 'Parallel to.', ex: 'l_1 \\parallel l_2' },
	{ cmd: '\\mid', args: '', insert: '\\mid', cursor: 4, cat: 'Relation', doc: 'Divides / conditional bar.', ex: 'P(A \\mid B)' },
	{ cmd: '\\nmid', args: '', insert: '\\nmid', cursor: 5, cat: 'Relation', doc: 'Does not divide.', ex: 'a \\nmid b' },
	{ cmd: '\\prec', args: '', insert: '\\prec', cursor: 5, cat: 'Relation', doc: 'Precedes.', ex: 'a \\prec b' },
	{ cmd: '\\succ', args: '', insert: '\\succ', cursor: 5, cat: 'Relation', doc: 'Succeeds.', ex: 'a \\succ b' },
	{ cmd: '\\models', args: '', insert: '\\models', cursor: 7, cat: 'Relation', doc: 'Models / entails.', ex: '\\Gamma \\models \\phi' },
	{ cmd: '\\vdash', args: '', insert: '\\vdash', cursor: 6, cat: 'Relation', doc: 'Proves / syntactic entailment.', ex: '\\Gamma \\vdash \\phi' },

	// --- Arrows ---
	{ cmd: '\\to', args: '', insert: '\\to', cursor: 3, cat: 'Arrow', doc: 'Right arrow (mapping / limit).', ex: 'f: X \\to Y' },
	{ cmd: '\\gets', args: '', insert: '\\gets', cursor: 5, cat: 'Arrow', doc: 'Left arrow (assignment).', ex: 'x \\gets x + 1' },
	{ cmd: '\\rightarrow', args: '', insert: '\\rightarrow', cursor: 11, cat: 'Arrow', doc: 'Right arrow.', ex: 'A \\rightarrow B' },
	{ cmd: '\\leftarrow', args: '', insert: '\\leftarrow', cursor: 10, cat: 'Arrow', doc: 'Left arrow.', ex: 'A \\leftarrow B' },
	{ cmd: '\\leftrightarrow', args: '', insert: '\\leftrightarrow', cursor: 15, cat: 'Arrow', doc: 'Left-right arrow.', ex: 'A \\leftrightarrow B' },
	{ cmd: '\\Rightarrow', args: '', insert: '\\Rightarrow', cursor: 11, cat: 'Arrow', doc: 'Double right arrow (implies).', ex: 'P \\Rightarrow Q' },
	{ cmd: '\\Leftarrow', args: '', insert: '\\Leftarrow', cursor: 10, cat: 'Arrow', doc: 'Double left arrow.', ex: 'P \\Leftarrow Q' },
	{ cmd: '\\Leftrightarrow', args: '', insert: '\\Leftrightarrow', cursor: 15, cat: 'Arrow', doc: 'Double left-right arrow (iff).', ex: 'P \\Leftrightarrow Q' },
	{ cmd: '\\implies', args: '', insert: '\\implies', cursor: 8, cat: 'Arrow', doc: 'Spaced logical implication arrow.', ex: 'P \\implies Q' },
	{ cmd: '\\impliedby', args: '', insert: '\\impliedby', cursor: 10, cat: 'Arrow', doc: 'Spaced reverse implication arrow.', ex: 'P \\impliedby Q' },
	{ cmd: '\\iff', args: '', insert: '\\iff', cursor: 4, cat: 'Arrow', doc: 'If and only if arrow.', ex: 'P \\iff Q' },
	{ cmd: '\\mapsto', args: '', insert: '\\mapsto', cursor: 7, cat: 'Arrow', doc: 'Maps element to image.', ex: 'x \\mapsto x^2' },
	{ cmd: '\\longmapsto', args: '', insert: '\\longmapsto', cursor: 11, cat: 'Arrow', doc: 'Long maps-to arrow.', ex: 'x \\longmapsto x^2' },
	{ cmd: '\\longrightarrow', args: '', insert: '\\longrightarrow', cursor: 15, cat: 'Arrow', doc: 'Long right arrow.', ex: 'A \\longrightarrow B' },
	{ cmd: '\\longleftarrow', args: '', insert: '\\longleftarrow', cursor: 14, cat: 'Arrow', doc: 'Long left arrow.', ex: 'A \\longleftarrow B' },
	{ cmd: '\\uparrow', args: '', insert: '\\uparrow', cursor: 8, cat: 'Arrow', doc: 'Up arrow.', ex: '\\uparrow' },
	{ cmd: '\\downarrow', args: '', insert: '\\downarrow', cursor: 10, cat: 'Arrow', doc: 'Down arrow.', ex: '\\downarrow' },
	{ cmd: '\\nearrow', args: '', insert: '\\nearrow', cursor: 8, cat: 'Arrow', doc: 'Northeast diagonal arrow.', ex: '\\nearrow' },
	{ cmd: '\\searrow', args: '', insert: '\\searrow', cursor: 8, cat: 'Arrow', doc: 'Southeast diagonal arrow.', ex: '\\searrow' },
	{ cmd: '\\hookrightarrow', args: '', insert: '\\hookrightarrow', cursor: 15, cat: 'Arrow', doc: 'Injective / inclusion arrow.', ex: 'A \\hookrightarrow B' },
	{ cmd: '\\xrightarrow', args: '[below]{above}', insert: '\\xrightarrow{}', cursor: 13, cat: 'Arrow', doc: 'Extensible right arrow with label above.', ex: 'A \\xrightarrow{f} B' },
	{ cmd: '\\xleftarrow', args: '[below]{above}', insert: '\\xleftarrow{}', cursor: 12, cat: 'Arrow', doc: 'Extensible left arrow with label above.', ex: 'A \\xleftarrow{g} B' },

	// --- Logic & Symbols ---
	{ cmd: '\\forall', args: '', insert: '\\forall', cursor: 7, cat: 'Logic', doc: 'Universal quantifier (for all).', ex: '\\forall x \\in S' },
	{ cmd: '\\exists', args: '', insert: '\\exists', cursor: 7, cat: 'Logic', doc: 'Existential quantifier (there exists).', ex: '\\exists x' },
	{ cmd: '\\nexists', args: '', insert: '\\nexists', cursor: 8, cat: 'Logic', doc: 'Does not exist.', ex: '\\nexists x' },
	{ cmd: '\\neg', args: '', insert: '\\neg', cursor: 4, cat: 'Logic', doc: 'Logical negation.', ex: '\\neg P' },
	{ cmd: '\\emptyset', args: '', insert: '\\emptyset', cursor: 9, cat: 'Symbol', doc: 'Empty set.', ex: '\\emptyset' },
	{ cmd: '\\varnothing', args: '', insert: '\\varnothing', cursor: 11, cat: 'Symbol', doc: 'Slashed circle empty set.', ex: '\\varnothing' },
	{ cmd: '\\top', args: '', insert: '\\top', cursor: 4, cat: 'Symbol', doc: 'Tautology / transpose symbol.', ex: 'A^\\top' },
	{ cmd: '\\bot', args: '', insert: '\\bot', cursor: 4, cat: 'Symbol', doc: 'Contradiction / bottom.', ex: '\\bot' },
	{ cmd: '\\therefore', args: '', insert: '\\therefore', cursor: 10, cat: 'Symbol', doc: 'Therefore symbol.', ex: '\\therefore x=1' },
	{ cmd: '\\because', args: '', insert: '\\because', cursor: 8, cat: 'Symbol', doc: 'Because symbol.', ex: '\\because a=b' },
	{ cmd: '\\aleph', args: '', insert: '\\aleph', cursor: 6, cat: 'Symbol', doc: 'Aleph cardinal number.', ex: '\\aleph_0' },
	{ cmd: '\\hbar', args: '', insert: '\\hbar', cursor: 5, cat: 'Symbol', doc: 'Reduced Planck constant.', ex: '\\hbar' },
	{ cmd: '\\ell', args: '', insert: '\\ell', cursor: 4, cat: 'Symbol', doc: 'Script lowercase l.', ex: '\\ell' },
	{ cmd: '\\Re', args: '', insert: '\\Re', cursor: 3, cat: 'Symbol', doc: 'Real part symbol.', ex: '\\Re(z)' },
	{ cmd: '\\Im', args: '', insert: '\\Im', cursor: 3, cat: 'Symbol', doc: 'Imaginary part symbol.', ex: '\\Im(z)' },
	{ cmd: '\\angle', args: '', insert: '\\angle', cursor: 6, cat: 'Symbol', doc: 'Geometric angle.', ex: '\\angle ABC' },
	{ cmd: '\\degree', args: '', insert: '\\degree', cursor: 7, cat: 'Symbol', doc: 'Degree symbol.', ex: '90\\degree' },
	{ cmd: '\\dots', args: '', insert: '\\dots', cursor: 5, cat: 'Symbol', doc: 'Smart ellipsis.', ex: '1, 2, \\dots, n' },
	{ cmd: '\\ldots', args: '', insert: '\\ldots', cursor: 6, cat: 'Symbol', doc: 'Baseline ellipsis.', ex: 'x_1, \\ldots, x_n' },
	{ cmd: '\\cdots', args: '', insert: '\\cdots', cursor: 6, cat: 'Symbol', doc: 'Centered ellipsis.', ex: '1 + \\cdots + n' },
	{ cmd: '\\vdots', args: '', insert: '\\vdots', cursor: 6, cat: 'Symbol', doc: 'Vertical ellipsis.', ex: '\\vdots' },
	{ cmd: '\\ddots', args: '', insert: '\\ddots', cursor: 6, cat: 'Symbol', doc: 'Diagonal ellipsis.', ex: '\\ddots' },
	{ cmd: '\\prime', args: '', insert: '\\prime', cursor: 6, cat: 'Symbol', doc: 'Prime symbol.', ex: 'f^\\prime(x)' },
	{ cmd: '\\square', args: '', insert: '\\square', cursor: 7, cat: 'Symbol', doc: 'QED / d\'Alembertian square.', ex: '\\square' },
	{ cmd: '\\blacksquare', args: '', insert: '\\blacksquare', cursor: 12, cat: 'Symbol', doc: 'Filled QED square.', ex: '\\blacksquare' },
	{ cmd: '\\checkmark', args: '', insert: '\\checkmark', cursor: 10, cat: 'Symbol', doc: 'Checkmark symbol.', ex: '\\checkmark' },

	// --- Delimiters ---
	{ cmd: '\\left(', args: '... \\right)', insert: '\\left(  \\right)', cursor: 7, cat: 'Delimiter', doc: 'Auto-scaling parentheses.', ex: '\\left(\\frac{a}{b}\\right)' },
	{ cmd: '\\left[', args: '... \\right]', insert: '\\left[  \\right]', cursor: 7, cat: 'Delimiter', doc: 'Auto-scaling square brackets.', ex: '\\left[\\frac{a}{b}\\right]' },
	{ cmd: '\\left\\{', args: '... \\right\\}', insert: '\\left\\{  \\right\\}', cursor: 8, cat: 'Delimiter', doc: 'Auto-scaling curly braces.', ex: '\\left\\{x \\mid x>0\\right\\}' },
	{ cmd: '\\left|', args: '... \\right|', insert: '\\left|  \\right|', cursor: 7, cat: 'Delimiter', doc: 'Auto-scaling absolute value bars.', ex: '\\left|\\frac{a}{b}\\right|' },
	{ cmd: '\\left\\|', args: '... \\right\\|', insert: '\\left\\|  \\right\\|', cursor: 8, cat: 'Delimiter', doc: 'Auto-scaling norm double bars.', ex: '\\left\\|\\vec{v}\\right\\|' },
	{ cmd: '\\langle', args: '... \\rangle', insert: '\\langle , \\rangle', cursor: 8, cat: 'Delimiter', doc: 'Angle brackets / inner product.', ex: '\\langle u, v \\rangle' },
	{ cmd: '\\lfloor', args: '... \\rfloor', insert: '\\lfloor  \\rfloor', cursor: 8, cat: 'Delimiter', doc: 'Floor brackets.', ex: '\\lfloor x \\rfloor' },
	{ cmd: '\\lceil', args: '... \\rceil', insert: '\\lceil  \\rceil', cursor: 7, cat: 'Delimiter', doc: 'Ceiling brackets.', ex: '\\lceil x \\rceil' },
	{ cmd: '\\right', args: 'delim', insert: '\\right', cursor: 6, cat: 'Delimiter', doc: 'Closing auto-scaling delimiter.', ex: '\\left(x\\right)' },

	// --- Accents & Annotations ---
	{ cmd: '\\hat', args: '{x}', insert: '\\hat{}', cursor: 5, cat: 'Accent', doc: 'Hat accent (estimator / unit vector).', ex: '\\hat{x}' },
	{ cmd: '\\widehat', args: '{xy}', insert: '\\widehat{}', cursor: 9, cat: 'Accent', doc: 'Wide hat accent over multiple symbols.', ex: '\\widehat{ABC}' },
	{ cmd: '\\tilde', args: '{x}', insert: '\\tilde{}', cursor: 7, cat: 'Accent', doc: 'Tilde accent.', ex: '\\tilde{x}' },
	{ cmd: '\\widetilde', args: '{xy}', insert: '\\widetilde{}', cursor: 11, cat: 'Accent', doc: 'Wide tilde accent.', ex: '\\widetilde{xy}' },
	{ cmd: '\\bar', args: '{x}', insert: '\\bar{}', cursor: 5, cat: 'Accent', doc: 'Overbar (mean / conjugate).', ex: '\\bar{x}' },
	{ cmd: '\\overline', args: '{expr}', insert: '\\overline{}', cursor: 10, cat: 'Accent', doc: 'Line over an expression.', ex: '\\overline{x+y}' },
	{ cmd: '\\underline', args: '{expr}', insert: '\\underline{}', cursor: 11, cat: 'Accent', doc: 'Line under an expression.', ex: '\\underline{x+y}' },
	{ cmd: '\\vec', args: '{v}', insert: '\\vec{}', cursor: 5, cat: 'Accent', doc: 'Vector arrow accent.', ex: '\\vec{v}' },
	{ cmd: '\\overrightarrow', args: '{AB}', insert: '\\overrightarrow{}', cursor: 16, cat: 'Accent', doc: 'Wide right arrow over symbols.', ex: '\\overrightarrow{AB}' },
	{ cmd: '\\dot', args: '{x}', insert: '\\dot{}', cursor: 5, cat: 'Accent', doc: 'Single time-derivative dot.', ex: '\\dot{x}' },
	{ cmd: '\\ddot', args: '{x}', insert: '\\ddot{}', cursor: 6, cat: 'Accent', doc: 'Second time-derivative double dot.', ex: '\\ddot{x}' },
	{ cmd: '\\overbrace', args: '{expr}^{label}', insert: '\\overbrace{}^{}', cursor: 11, cat: 'Accent', doc: 'Horizontal brace above expression with label.', ex: '\\overbrace{a+b}^{2}' },
	{ cmd: '\\underbrace', args: '{expr}_{label}', insert: '\\underbrace{}_{}', cursor: 12, cat: 'Accent', doc: 'Horizontal brace below expression with label.', ex: '\\underbrace{a+b}_{n}' },
	{ cmd: '\\overset', args: '{top}{base}', insert: '\\overset{}{}', cursor: 9, cat: 'Accent', doc: 'Places a symbol above another.', ex: '\\overset{?}{=}' },
	{ cmd: '\\underset', args: '{bot}{base}', insert: '\\underset{}{}', cursor: 10, cat: 'Accent', doc: 'Places a symbol below another.', ex: '\\underset{x}{\\min}' },
	{ cmd: '\\cancel', args: '{expr}', insert: '\\cancel{}', cursor: 8, cat: 'Accent', doc: 'Draws a diagonal strike-through cancellation.', ex: '\\cancel{x}' },
	{ cmd: '\\boxed', args: '{expr}', insert: '\\boxed{}', cursor: 7, cat: 'Accent', doc: 'Frames the expression in a box.', ex: '\\boxed{E=mc^2}' },

	// --- Fonts & Colors ---
	{ cmd: '\\text', args: '{words}', insert: '\\text{}', cursor: 6, cat: 'Font', doc: 'Normal upright text inside math.', ex: 'x \\text{ if } x>0' },
	{ cmd: '\\mathrm', args: '{text}', insert: '\\mathrm{}', cursor: 8, cat: 'Font', doc: 'Upright Roman math font.', ex: '\\mathrm{d}x' },
	{ cmd: '\\mathbf', args: '{text}', insert: '\\mathbf{}', cursor: 8, cat: 'Font', doc: 'Bold upright math font.', ex: '\\mathbf{v}' },
	{ cmd: '\\mathit', args: '{text}', insert: '\\mathit{}', cursor: 8, cat: 'Font', doc: 'Italic math font.', ex: '\\mathit{diff}' },
	{ cmd: '\\mathsf', args: '{text}', insert: '\\mathsf{}', cursor: 8, cat: 'Font', doc: 'Sans-serif math font.', ex: '\\mathsf{T}' },
	{ cmd: '\\mathtt', args: '{text}', insert: '\\mathtt{}', cursor: 8, cat: 'Font', doc: 'Monospace typewriter math font.', ex: '\\mathtt{code}' },
	{ cmd: '\\mathbb', args: '{R}', insert: '\\mathbb{}', cursor: 8, cat: 'Font', doc: 'Blackboard bold (sets ℝ, ℕ, ℤ, ℂ).', ex: '\\mathbb{R}^n' },
	{ cmd: '\\mathcal', args: '{L}', insert: '\\mathcal{}', cursor: 9, cat: 'Font', doc: 'Calligraphic uppercase math font.', ex: '\\mathcal{L}' },
	{ cmd: '\\mathfrak', args: '{g}', insert: '\\mathfrak{}', cursor: 10, cat: 'Font', doc: 'Fraktur / Lie algebra font.', ex: '\\mathfrak{g}' },
	{ cmd: '\\mathscr', args: '{F}', insert: '\\mathscr{}', cursor: 9, cat: 'Font', doc: 'Formal script font.', ex: '\\mathscr{F}' },
	{ cmd: '\\boldsymbol', args: '{sym}', insert: '\\boldsymbol{}', cursor: 12, cat: 'Font', doc: 'Bold Greek or math symbols.', ex: '\\boldsymbol{\\alpha}' },
	{ cmd: '\\textcolor', args: '{color}{expr}', insert: '\\textcolor{}{}', cursor: 11, cat: 'Color', doc: 'Colors a math subexpression.', ex: '\\textcolor{crimson}{x^2}' },
	{ cmd: '\\color', args: '{color}', insert: '\\color{}', cursor: 7, cat: 'Color', doc: 'Switches text color for following tokens.', ex: '{\\color{teal} x+y}' },
	{ cmd: '\\colorbox', args: '{color}{text}', insert: '\\colorbox{}{}', cursor: 10, cat: 'Color', doc: 'Colored background box around text.', ex: '\\colorbox{gold}{x}' },

	// --- Spacing ---
	{ cmd: '\\,', args: '', insert: '\\,', cursor: 2, cat: 'Space', doc: 'Thin space (3/18 em), standard before dx.', ex: '\\int x\\,dx' },
	{ cmd: '\\;', args: '', insert: '\\;', cursor: 2, cat: 'Space', doc: 'Thick space (5/18 em).', ex: 'a\\;b' },
	{ cmd: '\\:', args: '', insert: '\\:', cursor: 2, cat: 'Space', doc: 'Medium space (4/18 em).', ex: 'a\\:b' },
	{ cmd: '\\!', args: '', insert: '\\!', cursor: 2, cat: 'Space', doc: 'Negative thin space.', ex: 'a\\!b' },
	{ cmd: '\\quad', args: '', insert: '\\quad', cursor: 5, cat: 'Space', doc: '1em horizontal space.', ex: 'a \\quad b' },
	{ cmd: '\\qquad', args: '', insert: '\\qquad', cursor: 6, cat: 'Space', doc: '2em horizontal space.', ex: 'a \\qquad b' },
	{ cmd: '\\phantom', args: '{expr}', insert: '\\phantom{}', cursor: 9, cat: 'Space', doc: 'Invisible box matching width & height of expr.', ex: 'a\\phantom{=}b' },

	// --- Environments ---
	{ cmd: '\\begin{aligned}', args: '... \\end{aligned}', insert: '\\begin{aligned}\n  &= \n\\end{aligned}', cursor: 18, cat: 'Environment', doc: 'Multi-line equations aligned at &.', ex: '\\begin{aligned} a &= 1 \\\\ b &= 2 \\end{aligned}' },
	{ cmd: '\\begin{gathered}', args: '... \\end{gathered}', insert: '\\begin{gathered}\n  \n\\end{gathered}', cursor: 19, cat: 'Environment', doc: 'Centered multi-line equations.', ex: '\\begin{gathered} a=1 \\\\ b=2 \\end{gathered}' },
	{ cmd: '\\begin{matrix}', args: '... \\end{matrix}', insert: '\\begin{matrix}\n   &  \\\\\n   & \n\\end{matrix}', cursor: 17, cat: 'Environment', doc: 'Plain matrix without brackets.', ex: '\\begin{matrix} a & b \\\\ c & d \\end{matrix}' },
	{ cmd: '\\begin{pmatrix}', args: '... \\end{pmatrix}', insert: '\\begin{pmatrix}\n   &  \\\\\n   & \n\\end{pmatrix}', cursor: 18, cat: 'Environment', doc: 'Parenthesized matrix.', ex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
	{ cmd: '\\begin{bmatrix}', args: '... \\end{bmatrix}', insert: '\\begin{bmatrix}\n   &  \\\\\n   & \n\\end{bmatrix}', cursor: 18, cat: 'Environment', doc: 'Square-bracket matrix.', ex: '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}' },
	{ cmd: '\\begin{Bmatrix}', args: '... \\end{Bmatrix}', insert: '\\begin{Bmatrix}\n   &  \\\\\n   & \n\\end{Bmatrix}', cursor: 18, cat: 'Environment', doc: 'Curly-brace matrix.', ex: '\\begin{Bmatrix} a & b \\\\ c & d \\end{Bmatrix}' },
	{ cmd: '\\begin{vmatrix}', args: '... \\end{vmatrix}', insert: '\\begin{vmatrix}\n   &  \\\\\n   & \n\\end{vmatrix}', cursor: 18, cat: 'Environment', doc: 'Determinant matrix with single vertical bars.', ex: '\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}' },
	{ cmd: '\\begin{Vmatrix}', args: '... \\end{Vmatrix}', insert: '\\begin{Vmatrix}\n   &  \\\\\n   & \n\\end{Vmatrix}', cursor: 18, cat: 'Environment', doc: 'Norm matrix with double vertical bars.', ex: '\\begin{Vmatrix} a & b \\\\ c & d \\end{Vmatrix}' },
	{ cmd: '\\begin{cases}', args: '... \\end{cases}', insert: '\\begin{cases}\n   & \\text{if }  \\\\\n   & \\text{otherwise}\n\\end{cases}', cursor: 16, cat: 'Environment', doc: 'Piecewise function definition.', ex: '\\begin{cases} x & x\\ge 0 \\\\ -x & x<0 \\end{cases}' },
	{ cmd: '\\begin{dcases}', args: '... \\end{dcases}', insert: '\\begin{dcases}\n   & \\text{if }  \\\\\n   & \\text{otherwise}\n\\end{dcases}', cursor: 17, cat: 'Environment', doc: 'Display-style piecewise cases.', ex: '\\begin{dcases} \\frac{1}{x} & x\\neq 0 \\\\ 0 & x=0 \\end{dcases}' },
	{ cmd: '\\begin{array}', args: '{cols} ... \\end{array}', insert: '\\begin{array}{cc}\n   &  \\\\\n   & \n\\end{array}', cursor: 20, cat: 'Environment', doc: 'Custom column-aligned array (l, c, r, |).', ex: '\\begin{array}{c|c} 1 & 2 \\\\ \\hline 3 & 4 \\end{array}' },

	// --- Counters ---
	{ cmd: '\\stepcounter', args: '{name}', insert: '\\stepcounter{}', cursor: 13, cat: 'Counter', doc: 'Increments a custom counter by 1.', ex: '\\text{(counter +1)}' },
	{ cmd: '\\setcounter', args: '{name}{val}', insert: '\\setcounter{}{}', cursor: 12, cat: 'Counter', doc: 'Sets a custom counter to a specific integer.', ex: '\\text{(set counter)}' },
	{ cmd: '\\addtocounter', args: '{name}{delta}', insert: '\\addtocounter{}{}', cursor: 14, cat: 'Counter', doc: 'Adds an integer delta to a custom counter.', ex: '\\text{(add counter)}' },
	{ cmd: '\\arabic', args: '{name}', insert: '\\arabic{}', cursor: 8, cat: 'Counter', doc: 'Prints a custom counter as Arabic numerals (1, 2, 3).', ex: '1, 2, 3' },
	{ cmd: '\\roman', args: '{name}', insert: '\\roman{}', cursor: 7, cat: 'Counter', doc: 'Prints a custom counter as lowercase Roman numerals.', ex: '\\text{i, ii, iii}' },
	{ cmd: '\\Roman', args: '{name}', insert: '\\Roman{}', cursor: 7, cat: 'Counter', doc: 'Prints a custom counter as uppercase Roman numerals.', ex: '\\text{I, II, III}' }
];

// =============================================================================
// MACROS, ENVIRONMENTS, COUNTERS & GLOBAL PREAMBLE COMPILER
// =============================================================================

function toRoman(num) {
	const n = Math.max(0, Math.floor(Number(num) || 0));
	if (n === 0) return '0';
	const map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
	let rem = n;
	let out = '';
	for (const [val, sym] of map) {
		while (rem >= val) { out += sym; rem -= val; }
	}
	return out;
}

function toAlph(num) {
	const n = Math.max(1, Math.floor(Number(num) || 1));
	return String.fromCharCode(96 + (((n - 1) % 26) + 1));
}

function readBalancedBraces(src, startIdx) {
	if (src[startIdx] !== '{') return null;
	let depth = 0;
	for (let i = startIdx; i < src.length; i++) {
		if (src[i] === '\\') { i++; continue; }
		if (src[i] === '{') depth++;
		else if (src[i] === '}') {
			depth--;
			if (depth === 0) return { content: src.slice(startIdx + 1, i), end: i + 1 };
		}
	}
	return null;
}

/**
 * Parses global LaTeX preamble definitions (\newcommand, \DeclareMathOperator,
 * \def, \newenvironment, \newcounter, \setcounter) and merges with UI settings.
 */
export function compileLatexConfig(settings) {
	const cfg = { ...DEFAULT_SETTINGS, ...(settings || {}) };
	/** @type {Record<string, string>} */
	const macros = {};
	/** @type {Array<{name: string, args: number, before: string, after: string}>} */
	const environments = [];
	/** @type {Record<string, number>} */
	const counterDefaults = {};

	if (cfg.macros && typeof cfg.macros === 'object') {
		for (const [k, v] of Object.entries(cfg.macros)) {
			if (!k || typeof v !== 'string') continue;
			const key = k.startsWith('\\') ? k.trim() : `\\${k.trim()}`;
			macros[key] = v;
		}
	}

	if (Array.isArray(cfg.environments)) {
		for (const env of cfg.environments) {
			if (env && env.name) {
				environments.push({
					name: String(env.name).trim(),
					args: Number(env.args) || 0,
					before: String(env.before || ''),
					after: String(env.after || '')
				});
			}
		}
	}

	if (Array.isArray(cfg.counters)) {
		for (const c of cfg.counters) {
			if (c && c.name) {
				counterDefaults[String(c.name).trim()] = Number(c.initial) || 0;
			}
		}
	}

	let rawPrefix = '';
	const preamble = typeof cfg.customPreamble === 'string' ? cfg.customPreamble : '';
	if (preamble.trim().length > 0) {
		const stripped = preamble.replace(/(^|[^\\])%[^\n]*/g, '$1');
		let i = 0;
		const leftovers = [];

		while (i < stripped.length) {
			const rest = stripped.slice(i);

			const nc = rest.match(/^\\(?:re|provide)?newcommand\*?\s*\{\s*(\\[a-zA-Z]+)\s*\}\s*(?:\[(\d+)\])?\s*/);
			if (nc) {
				const body = readBalancedBraces(stripped, i + nc[0].length);
				if (body) {
					macros[nc[1]] = body.content;
					i = body.end;
					continue;
				}
			}

			const dmo = rest.match(/^\\DeclareMathOperator(\*?)\s*\{\s*(\\[a-zA-Z]+)\s*\}\s*/);
			if (dmo) {
				const body = readBalancedBraces(stripped, i + dmo[0].length);
				if (body) {
					macros[dmo[2]] = dmo[1] ? `\\operatorname*{${body.content}}` : `\\operatorname{${body.content}}`;
					i = body.end;
					continue;
				}
			}

			const defM = rest.match(/^\\(?:g|e|x)?def\s*(\\[a-zA-Z]+)\s*(?:#\d)*\s*/);
			if (defM) {
				const body = readBalancedBraces(stripped, i + defM[0].length);
				if (body) {
					macros[defM[1]] = body.content;
					i = body.end;
					continue;
				}
			}

			const ne = rest.match(/^\\(?:re)?newenvironment\s*\{\s*([a-zA-Z0-9_*]+)\s*\}\s*(?:\[(\d+)\])?\s*/);
			if (ne) {
				const beforeGrp = readBalancedBraces(stripped, i + ne[0].length);
				if (beforeGrp) {
					let afterIdx = beforeGrp.end;
					while (afterIdx < stripped.length && /\s/.test(stripped[afterIdx])) afterIdx++;
					const afterGrp = readBalancedBraces(stripped, afterIdx);
					if (afterGrp) {
						environments.push({
							name: ne[1],
							args: Number(ne[2]) || 0,
							before: beforeGrp.content,
							after: afterGrp.content
						});
						i = afterGrp.end;
						continue;
					}
				}
			}

			const ncnt = rest.match(/^\\newcounter\s*\{\s*([a-zA-Z0-9_]+)\s*\}/);
			if (ncnt) {
				if (!(ncnt[1] in counterDefaults)) counterDefaults[ncnt[1]] = 0;
				i += ncnt[0].length;
				continue;
			}

			const scnt = rest.match(/^\\setcounter\s*\{\s*([a-zA-Z0-9_]+)\s*\}\s*\{\s*(-?\d+)\s*\}/);
			if (scnt) {
				counterDefaults[scnt[1]] = Number(scnt[2]) || 0;
				i += scnt[0].length;
				continue;
			}

			leftovers.push(stripped[i]);
			i++;
		}

		rawPrefix = leftovers.join('').trim();
	}

	// Pre-compile environment regexes once at config compile time
	const compiledEnvs = environments.map((env) => {
		const escName = env.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		return {
			...env,
			re: new RegExp(`\\\\begin\\{${escName}\\}([\\s\\S]*?)\\\\end\\{${escName}\\}`, 'g')
		};
	});

	const hasDefaultCounters = Object.keys(counterDefaults).length > 0;
	/** @type {Map<string, RegExp>} */
	const theCounterRegexCache = new Map();
	const getTheCounterRe = (name) => {
		let re = theCounterRegexCache.get(name);
		if (!re) {
			re = new RegExp(`\\\\the${name}\\b`, 'g');
			theCounterRegexCache.set(name, re);
		}
		return re;
	};
	const COUNTER_CMD_RE = /\\(?:(?:ref)?stepcounter|setcounter|addtocounter|arabic|roman|Roman|alph|Alph|the[a-zA-Z0-9_]+)\b/;

	const preprocess = (latex, counterState) => {
		let out = rawPrefix ? `${rawPrefix} ${latex}` : latex;

		if (compiledEnvs.length > 0 && out.includes('\\begin{')) {
			for (const env of compiledEnvs) {
				env.re.lastIndex = 0;
				out = out.replace(env.re, (_, body) => {
					let inner = body;
					const capturedArgs = [];
					for (let a = 0; a < env.args; a++) {
						inner = inner.trimStart();
						const grp = readBalancedBraces(inner, 0);
						if (!grp) break;
						capturedArgs.push(grp.content);
						inner = inner.slice(grp.end);
					}
					const sub = (tpl) => tpl.replace(/#(\d)/g, (__, idx) => capturedArgs[Number(idx) - 1] ?? '');
					return `${sub(env.before)}${inner}${sub(env.after)}`;
				});
			}
		}

		// Fast path: skip all counter regex passes when no counter command is present
		if (!COUNTER_CMD_RE.test(out)) {
			return out;
		}

		const state = counterState || { ...counterDefaults };
		const ensure = (name) => {
			if (!(name in state)) state[name] = counterDefaults[name] || 0;
			return state[name];
		};

		out = out.replace(/\\(?:ref)?stepcounter\{([a-zA-Z0-9_]+)\}/g, (_, name) => {
			state[name] = ensure(name) + 1;
			return '';
		});
		out = out.replace(/\\setcounter\{([a-zA-Z0-9_]+)\}\{(-?\d+)\}/g, (_, name, val) => {
			state[name] = Number(val) || 0;
			return '';
		});
		out = out.replace(/\\addtocounter\{([a-zA-Z0-9_]+)\}\{(-?\d+)\}/g, (_, name, delta) => {
			state[name] = ensure(name) + (Number(delta) || 0);
			return '';
		});
		out = out.replace(/\\arabic\{([a-zA-Z0-9_]+)\}/g, (_, name) => String(ensure(name)));
		out = out.replace(/\\roman\{([a-zA-Z0-9_]+)\}/g, (_, name) => toRoman(ensure(name)).toLowerCase());
		out = out.replace(/\\Roman\{([a-zA-Z0-9_]+)\}/g, (_, name) => toRoman(ensure(name)));
		out = out.replace(/\\alph\{([a-zA-Z0-9_]+)\}/g, (_, name) => toAlph(ensure(name)));
		out = out.replace(/\\Alph\{([a-zA-Z0-9_]+)\}/g, (_, name) => toAlph(ensure(name)).toUpperCase());

		if (hasDefaultCounters || out.includes('\\the')) {
			const seen = new Set();
			for (const name of Object.keys(counterDefaults)) {
				seen.add(name);
				if (out.includes(`\\the${name}`)) {
					const theRe = getTheCounterRe(name);
					theRe.lastIndex = 0;
					out = out.replace(theRe, () => String(ensure(name)));
				}
			}
			for (const name of Object.keys(state)) {
				if (seen.has(name)) continue;
				if (out.includes(`\\the${name}`)) {
					const theRe = getTheCounterRe(name);
					theRe.lastIndex = 0;
					out = out.replace(theRe, () => String(ensure(name)));
				}
			}
		}

		return out;
	};

	return { macros, environments, counterDefaults, rawPrefix, preprocess };
}

export function buildAutocompleteList(compiled) {
	const list = [...LATEX_CATALOG];
	const existing = new Set(list.map((c) => c.cmd));

	for (const [cmd, body] of Object.entries(compiled.macros || {})) {
		if (existing.has(cmd)) continue;
		const argCount = (body.match(/#\d/g) || []).reduce((max, t) => Math.max(max, Number(t[1])), 0);
		const argsHint = argCount > 0 ? Array.from({ length: argCount }, (_, i) => `{#${i + 1}}`).join('') : '';
		const insert = argCount > 0 ? `${cmd}${'{}'.repeat(argCount)}` : cmd;
		const cursor = argCount > 0 ? cmd.length + 1 : cmd.length;
		list.unshift({
			cmd,
			args: argsHint,
			insert,
			cursor,
			cat: 'Custom Macro',
			doc: `User macro → ${body}`,
			ex: argCount === 0 ? cmd : body
		});
		existing.add(cmd);
	}

	for (const env of (compiled.environments || [])) {
		const cmd = `\\begin{${env.name}}`;
		if (existing.has(cmd)) continue;
		const insert = `\\begin{${env.name}}\n  \n\\end{${env.name}}`;
		list.unshift({
			cmd,
			args: env.args > 0 ? `${'{arg}'.repeat(env.args)} ...` : `... \\end{${env.name}}`,
			insert,
			cursor: cmd.length + 3,
			cat: 'Custom Env',
			doc: `User environment (${env.before} ... ${env.after})`,
			ex: `${env.before} x ${env.after}`
		});
		existing.add(cmd);
	}

	for (const name of Object.keys(compiled.counterDefaults || {})) {
		const cmd = `\\the${name}`;
		if (existing.has(cmd)) continue;
		list.unshift({
			cmd,
			args: '',
			insert: cmd,
			cursor: cmd.length,
			cat: 'Custom Counter',
			doc: `Prints current value of custom counter "${name}".`,
			ex: String(compiled.counterDefaults[name] || 0)
		});
		existing.add(cmd);
	}

	return list.map((item) => ({
		...item,
		cmdLower: item.cmd.toLowerCase()
	}));
}

export function highlightLatex(src) {
	if (!src) return '';
	const re = /(%[^\n]*)|(\\[a-zA-Z]+|\\[^a-zA-Z\s])|([{}[\]()])|([\^_&])|(\d+(?:\.\d+)?)/g;
	let out = '';
	let last = 0;
	let m;
	while ((m = re.exec(src)) !== null) {
		if (m.index > last) out += escapeHtml(src.slice(last, m.index));
		if (m[1]) out += `<span class="teq-hl-comment">${escapeHtml(m[1])}</span>`;
		else if (m[2]) out += `<span class="teq-hl-cmd">${escapeHtml(m[2])}</span>`;
		else if (m[3]) out += `<span class="teq-hl-brace">${escapeHtml(m[3])}</span>`;
		else if (m[4]) out += `<span class="teq-hl-op">${escapeHtml(m[4])}</span>`;
		else if (m[5]) out += `<span class="teq-hl-num">${escapeHtml(m[5])}</span>`;
		last = re.lastIndex;
	}
	if (last < src.length) out += escapeHtml(src.slice(last));
	if (src.endsWith('\n')) out += ' ';
	return out;
}
