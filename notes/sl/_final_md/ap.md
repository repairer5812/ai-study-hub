## 통합 비교표

05강부터 08강까지 다시 나오거나 헷갈리기 쉬운 개념을 짝지어 비교한다. 장표와 녹음에 있는 내용만 썼다. 쪽 번호는 그 강의 장표 쪽이고, 녹음 시각은 그 강의 녹음 기준이다.

### 비교 1. 임계값 하나의 지표와 곡선 지표 (05강)

| 지표 | 식 | 강의의 예와 설명 |
|---|---|---|
| 정확도 | $\frac{TP+TN}{TP+FN+FP+TN}$ | 레이블 1이 5개, 0이 95개인 자료에서 $TP = 1$, $FN = 4$, $FP = 4$, $TN = 91$이면 0.92다(9쪽). 모두 음성으로 예측해도 0.95가 나와, 정확도만 보면 문제를 놓친다 [12:55] [13:52] |
| 정밀도 | $\frac{TP}{TP+FP}$ | 양성으로 예측한 것 중 실제 양성의 비율이다. 높으면 거짓 경보가 적다 [08:29]. 9쪽의 예에서는 0.20, 모두 양성으로 예측하면 0.05다(10쪽) |
| 재현율(TPR) | $\frac{TP}{TP+FN}$ | 실제 양성 중 찾아낸 비율이다. 모두 양성으로 예측하면 1이 되므로 재현율만 높이는 것은 쉽다 [12:13] |
| FPR | $\frac{FP}{TN+FP}$ | 실제 음성 중 틀린 비율로, ROC 곡선의 가로축이다(12쪽) |
| F1 점수 | $2 \cdot \frac{\text{precision} \cdot \text{recall}}{\text{precision} + \text{recall}}$ | 정밀도와 재현율의 조화평균이다(11쪽). 둘 다 정확해야 1에 가까워지고, 모델을 수 하나로 비교할 때 쓴다 [21:08] [22:14] |
| 같은 재현율에서 정밀도 비교 | 식 없음 | 119 심정지 예측은 재현율 85%, 중환자실 예측은 80% 정도가 나오는 임계값을 정하고 그때의 정밀도를 비교한다 [18:10] [19:13] [19:52] |
| AUROC | 임계값별 (FPR, TPR) 곡선의 면적 | 변별력이 없으면 0.5, 순서가 뒤집히면 0.5보다 낮다 [29:22] [29:38]. 레이블 불균형이 크면 높게 나와 절대 기준으로 쓸 수 없고, 모델끼리의 상대 비교에 쓴다 [25:27] [25:41] |
| AUPRC | 임계값별 (Recall, Precision) 곡선의 면적 | 입력과 상관없이 레이블 비율만큼 무작위로 예측하는 널 모델은 레이블 비율(10%면 0.1) 정도가 나온다 [27:19] [27:36]. 불균형이 심하면 0.4도 달성하기 어렵다 [28:09] |

임계값을 낮추면 양성 예측이 많아져 재현율이 좋아지고 정밀도는 떨어진다. 임계값을 높이면 그 반대다 [17:02] [17:55]. 교수님은 균형 잡힌 의료 자료에서 AUROC 0.75면 좋은 모델, 0.8이면 우수, 0.85보다 높으면 매우 좋은 모델로 보지만, 레이블 불균형이 심한 자료에서는 이 기준이 의미가 없다고 했다 [26:00] [26:14].

### 비교 2. 훈련, 검증, 시험 데이터 (05강, 06강)

| 데이터나 방법 | 하는 일 | 주의할 점 |
|---|---|---|
| 훈련 세트 | 모델을 학습한다 | 손실에 직접 관여한 표본이라 평가에 쓰지 않는다(05강 [00:53] [01:00]) |
| 검증 세트 | $\lambda$ 같은 초매개변수를 고른다(06강 15쪽) | 검증 세트와 시험 세트가 같은 분포에서 나왔다고 가정한다. 고른 모형이나 초매개변수가 검증 세트에 과적합할 수 있다(06강 17쪽) |
| 홀드아웃 시험 세트 | 학습에 관여하지 않은 자료로 새 표본에서의 성능을 잰다 | 초매개변수 튜닝과 조기 종료에도 쓰지 않는다. 점수를 보고 다시 고치기를 되풀이하면 시험 세트에 맞춰질 수 있다(05강 [01:33] [02:05] [02:53]) |
| K겹 교차검증 | 훈련 데이터를 $K$개로 나눠 $K-1$개로 학습하고 남은 하나로 검증하기를 $K$번 한 뒤, 검증 오차를 평균 낸다 | 모든 부분이 정확히 한 번씩 검증에 쓰인다(06강 18쪽) |
| 층화 K겹 교차검증 | 폴드마다 레이블 비율을 같게 유지한다(06강 20쪽) | 무작위로 나누면 레이블이 한 폴드에 몰릴 수 있다(06강 [1:00:56] [1:01:15]) |
| 무작위 분할 반복 | 훈련 80, 검증 20으로 무작위로 나누기를 여러 번 한다(06강 18쪽, 21쪽) | 64대 16대 20으로 나누기도 한다(06강 [1:00:22]) |
| 조기 종료 | 검증 오차가 오르기 시작해도 인내 구간(patience)만큼 더 보고 멈춘 뒤, 검증 오차가 가장 낮았던 체크포인트를 불러온다(06강 [1:02:07] [1:02:28]) | 너무 일찍 멈추면 과소적합, 너무 오래 돌리면 과적합이다 |

### 비교 3. 가로축이 다른 그래프 (06강)

| 그래프 | 가로축 | 왼쪽 | 오른쪽 | 쪽 |
|---|---|---|---|---|
| 편향과 분산 | 모형 복잡도 | 제곱편향이 크다 | 분산이 크다 | 11쪽 |
| 정규화 | $\lambda$ | 과적합 | 과소적합 | 14쪽 |
| 조기 종료 | 반복 횟수 | 과소적합 | 과적합 | 22쪽 |
| 학습 곡선 | 훈련 표본 수 | Regime 1, 고분산: 모델을 단순하게, 표본을 더 모은다 | Regime 2, 고편향: 모델을 복잡하게, 특성을 더한다 | 26쪽 |

앞의 세 그래프에서 시험 오차나 검증 오차가 가장 낮은 곳이 스윗 스팟이다 [45:34]. 학습 곡선의 Regime 1은 훈련 오차와 검증 오차의 간격이 크고, Regime 2는 두 오차가 모두 허용 오차보다 높다(26쪽, [1:07:39]). 조기 종료도 정규화처럼 가중치가 훈련 데이터에만 잘 맞는 쪽으로 지나치게 가는 것을 막는다 [55:31] [1:05:07].

### 비교 4. 같은 기호, 다른 뜻

| 기호 | 뜻과 다룬 곳 |
|---|---|
| $\tau$ | 05강: 분류 임계값(18쪽). 07강: 관측 시간 $\tau = \min(t, c)$(28쪽) |
| $\lambda$ | 06강: 정규화 강도(9쪽). 07강: 위험률 $\lambda(t) = f(t)/S(t)$(38쪽) |
| $h$ | 06강: 참함수 $h(\mathbf{x})$, 훈련 세트 $D$로 학습한 예측 $h_D(\mathbf{x})$(4~7쪽). 07강: 위험률 정의에서 0으로 보내는 구간 길이 $h$(38쪽) |
| $R$ | 06강: 경험적 위험 $R_{emp}$, 정규화항 $\mathcal{R}(\mathbf{w})$(9쪽, 19쪽). 07강: 위험 함수 $R(t \mid \mathbf{x}) = \mathbb{P}(T \le t \mid \mathbf{x})$(30쪽), 콕스 모형의 위험집합 $R(t_j)$(76쪽) |
| $f$ | 06강: $k$번째 라운드에서 학습한 모형 $f^{(k)}$(19쪽). 07강: 사건 시간의 밀도 $f(t)$(37쪽) |
| $\epsilon$ | 06강: 레이블에 더해지는 잡음 $y = h(\mathbf{x}) + \epsilon$(4쪽). 08강: 확산 모델에서 $\epsilon_\theta$가 예측하는 잡음 $\epsilon \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$(50쪽) |
| $\mathbf{w}$, $W$ | 06강: 가중치 $\mathbf{w}$(9쪽). 07강: AFT의 오차항 $W_i$(66쪽) |
| $\sigma$ | 06강: 장표 식 끝의 잡음 항 $\sigma_\epsilon$(4쪽). 07강: AFT의 척도 $\sigma$(71쪽) |
| $T$ | 07강: 사건 시간 확률변수 $T$(28쪽). 08강: 시퀀스 길이(31쪽), 확산 단계 수(46쪽) |

### 비교 5. 비슷한 이름, 다른 양

| 이름 | 무엇인가 | 다룬 곳 |
|---|---|---|
| 경험적 위험 | 표본에서 계산한 평균 손실 $R_{emp}$ | 06강 9쪽, 19쪽 |
| 위험 함수(risk function) | $t$ 전에 사건이 일어날 확률 $R(t \mid \mathbf{x}) = \mathbb{P}(T \le t \mid \mathbf{x})$, $t$에 대해 단조 증가 | 07강 30쪽, 32쪽 |
| 위험률(hazard) | $t$까지 살아 있다는 조건에서 $t$의 순간 사건 비율 $\lambda(t) = f(t)/S(t)$, 음수가 아니다 | 07강 38쪽 |
| 누적 위험함수 | $\Lambda(t) = \int_0^t \lambda(s)\,ds = -\log S(t)$ | 07강 39쪽 |
| 위험비(hazard ratio) | 비례 위험 모형에서 시간에 대해 상수인 $\lambda_1(t)/\lambda_2(t)$, 상대 위험(relative risk)이라고도 한다 | 07강 59쪽 |
| 밀도와 위험률 | 70세에 죽는 사람이 100세보다 많아 70세의 밀도가 더 높지만, 100세인 사람의 사망 위험이 더 크다. 그래서 그때까지 살아 있다는 조건을 붙인 위험률을 쓴다 | 07강 34~36쪽, [40:33] [41:16] |
| 우도 | $\mathcal{L}(\theta) = P(X = x; \theta)$, 관측 자료 $x$를 고정한 $\theta$의 함수이고 확률분포가 아니다 | 07강 46쪽 |
| 부분우도 | 콕스 모형에서 사건 시각들의 순서로 만든 식, 엄밀한 의미의 우도가 아니다 | 07강 75~76쪽 |
| 편향, 분산, 잡음 | 편향은 훈련 데이터가 무한해도 남는 오차, 분산은 다른 훈련 세트로 학습하면 분류기가 바뀌는 정도, 잡음은 데이터에 원래 있는 잡음으로 줄일 수 없다 | 06강 10쪽 |
| 정규화(regularization)와 정규화(normalization) | 앞의 것은 손실에 $\lambda \cdot \mathcal{R}(\mathbf{w})$를 더해 모형의 자유도를 조절한다. 뒤의 것은 $p_\theta(\mathbf{x})$의 합이나 적분이 1이 되게 하는 조건이다 | 06강 9쪽, 14쪽, 08강 28~29쪽 |
| ELBO와 음의 ELBO | 확산 모델은 평균 음의 로그우도의 상한인 $L$(음의 ELBO)을 줄인다 | 08강 47쪽 |

### 비교 6. 같은 최대우도 원리, 다른 관측 정보

| 상황 | 최적화하는 식 | 다룬 곳 |
|---|---|---|
| 모든 사건을 관측, 지수분포 | $\mathcal{L}(\lambda; \mathcal{D}) = \prod_{i=1}^n \lambda \exp(-\lambda \tau_i)$, 추정값은 관측 시간 평균의 역수다 | 07강 47쪽, [1:20:16] |
| 우측 검열 자료 | $\mathcal{L}(\theta; \mathcal{D}) = \prod_{i=1}^n f(\tau_i; \theta)^{\delta_i} \cdot S(\tau_i; \theta)^{1-\delta_i}$ | 07강 50쪽 |
| 상수 위험률과 검열 | $\hat{\lambda}_{MLE} = \frac{\sum_{i=1}^n \delta_i}{\sum_{i=1}^n \tau_i}$ | 07강 51쪽 |
| 지수 회귀 | $\sum_{i=1}^n \big[\delta_i \cdot \tilde{\beta}^\top \tilde{x}_i - \tau_i \cdot \exp(\tilde{\beta}^\top \tilde{x}_i)\big]$, 닫힌 해가 없어 반복법을 쓴다 | 07강 58쪽 |
| AFT | $\prod_{i=1}^n f_i(\tau_i)^{\delta_i} \cdot S(\tau_i)^{1-\delta_i}$, 로그정규이면 $S(\tau_i) = 1 - \Phi\big(\frac{y_i - \beta^\top x_i}{\sigma}\big)$ | 07강 71쪽 |
| 콕스 모형(시험 제외) | 부분우도 $\prod_j \frac{\exp(\beta^\top x_j)}{\sum_{k \in R(t_j)} \exp(\beta^\top x_k)}$ | 07강 76쪽 |
| 판별 모델 | $\max_\theta \sum_{(x,y) \sim D} \log p_\theta(y \mid x)$ | 08강 9쪽 |
| 생성 모델 | $\max_\theta \sum_{x \sim D} \log p_\theta(x)$ | 08강 9쪽 |
| 자기회귀 모델 | $p(x) = \prod_{t=1}^{T} p(x_t \mid x_{t-1}, \dots, x_1)$의 로그우도를 최대화 | 08강 31쪽 |
| 확산 모델 | $\mathbb{E}_{q(\mathbf{x}_0)}[-\log p_\theta(\mathbf{x}_0)] \le L$인 $L$을 최소화 | 08강 47쪽 |

### 비교 7. 비례 위험 모형과 가속 실패 시간 모형 (07강)

| 항목 | 비례 위험 모형(PH) | 가속 실패 시간 모형(AFT) |
|---|---|---|
| 모형화하는 것 | 위험률을 직접: $\lambda_i(t) = \lambda_0(t) \exp(\beta^\top x_i)$(56쪽, 73쪽) | 로그 사건 시간: $Y_i = \log T_i = \beta^\top x_i + W_i = \eta_i + W_i$(66쪽) |
| 공변량의 작용 | 공통 기저 위험률에 곱해진다(56쪽) | 기저 사건 시간에 배율이 곱해진다: $T_i = \exp(\eta_i) T_{0i}$(67쪽) |
| 생존함수와 위험률 | 위험비 $\lambda_1(t)/\lambda_2(t)$가 시간에 대해 상수다(59쪽) | $S_i(t) = S_0(e^{-\eta_i} t)$, $\lambda_i(t) = \lambda_0(e^{-\eta_i} t)\, e^{-\eta_i}$(68~69쪽) |
| 생존곡선의 교차 | 위험률의 비가 시간에 따라 바뀌지 않아 생존곡선이 교차하지 않는다. 교수님은 이것을 가장 큰 한계로 들었다 [2:14:11] [2:14:49] | 간격이 일정하지 않아 비례 가정이 깨지고, 뒤로 가면 교차가 일어날 수 있다 [2:44:39] [2:44:56] |
| 해석 | 상대 위험을 구하기 쉬워 많이 쓴다 [2:16:57] | 사건을 앞당기거나 미뤘다는 정도만 알 수 있어 일관된 해석이 어렵다. 의료, 교육 분야는 PH로 해석한다 [2:45:15] [2:45:55] |
| 시험 | 지수 회귀의 벡터 미분은 시키지 않는다 [1:58:07] [1:58:11] | 숙제로 낸다. 전체 유도는 시험에 내지 않고 참거짓 정도는 낼 수 있다 [2:35:55] [2:36:13] |

$\eta_i > 0$이면 $e^{-\eta_i} t < t$이므로 사건이 기저보다 늦게 일어난다 [2:43:21] [2:43:36]. 콕스 모형은 PH 식에서 $\lambda_0(t)$에 모양 가정을 두지 않는 준모수 모형이다(73쪽). 시험에 내지 않는다 [2:58:22].

### 비교 8. 분류, 회귀, 생존 분석 (07강)

| 구분 | 이진 분류 | 회귀 | 생존 분석 |
|---|---|---|---|
| 자료 | $\{(\mathbf{x}_i, y_i)\}_{i=1}^N$, $y_i \in \{0, 1\}$ | $\{(\mathbf{x}_i, y_i)\}_{i=1}^N$, $y_i \in \mathbb{R}$ | $\{(\mathbf{x}_i, \delta_i, \tau_i)\}_{i=1}^N$, $\delta_i \in \{0, 1\}$, $\tau_i \in \mathbb{R}_+$ |
| 예측 | $\hat{y} \in [0, 1]$ | $\hat{y} \in \mathbb{R}$ | 모든 $t \in \mathbb{R}_+$에서 $R(t \mid \mathbf{x}) \in [0, 1]$, $t$에 대해 단조 증가 |
| 환자 1 | 30일 재입원: 예 | 13일 | 사건 |
| 환자 2 | 30일 재입원: 아니오 | 52일 | 사건 |
| 환자 3 (마지막 추적 이후 모름) | 알 수 없다 | 알 수 없다 | 검열 표본으로 넣어 사건이 검열 시점 뒤에 일어난다는 정보를 쓴다 |

자료와 예측 행은 32쪽, 환자 예는 6~18쪽, 생존 분석의 처리는 29쪽이다. 검열 환자를 그냥 빼면 분포가 왜곡된다(21~22쪽). 교수님은 검열 표본을 지우면 사건이 빨리 일어난 표본 위주로 자료가 남아 우도가 앞으로 쏠린다고 설명했다 [1:34:07] [1:34:40].

## 유도 뼈대 모아보기

장표에 있는 유도를 장표의 단계대로 모았다. 줄 사이 설명은 장표 글과 교수님 녹음 설명에서 가져왔다. 교수님은 AUROC 유도는 관심 있는 학생이 보면 된다고 했고(05강 [29:59] [30:34]), 위험률 식은 전부 직접 유도할 수 있어야 하는 것은 아니지만 위험률 하나로 나머지를 모두 구할 수 있다는 점이 중요하다고 했다(07강 [1:09:19] [1:09:46]).

### AUROC = P(A > B) (05강 18~21쪽)

**출발.** $A$는 실제 양성 표본의 점수 분포, $B$는 실제 음성 표본의 점수 분포, $\tau$는 임계값이다. 점수가 $\tau$보다 크면 양성으로 예측하므로 $\text{TPR} = P(A > \tau)$, $\text{FPR} = P(B > \tau)$다.

$$
\begin{aligned}
\text{AUC} &= \int_0^1 \text{TPR}(x)\,dx = \int_0^1 P\big(A > \tau(x)\big)\,dx \\
\text{AUC} &= \mathbb{E}_x\big[P\big(A > \tau(x)\big)\big], \qquad x \sim U[0, 1) \qquad (1)
\end{aligned}
$$

- 첫째 줄: 가로축 값 $x$는 FPR이고, $\tau(x)$는 FPR이 $x$가 되는 임계값이다.
- 둘째 줄: $x$를 균등분포에서 뽑았다고 보면 적분은 TPR의 기댓값이 된다.

$$
\begin{aligned}
x &= \text{FPR} = P\big(B > \tau(x)\big) \\
P\big(B > \tau(x)\big) \sim U &\;\Rightarrow\; P\big(B < \tau(x)\big) \sim (1 - U) \sim U \;\Rightarrow\; F_B\big(\tau(x)\big) \sim U \qquad (2)
\end{aligned}
$$

- 첫째 줄: $x$는 그냥 FPR이다.
- 둘째 줄: $x$를 균등분포에서 뽑았으므로 $P(B > \tau(x))$도 균등분포를 따르고, 1에서 뺀 값도 균등분포라서 음성 점수의 누적분포함수 $F_B$에 $\tau(x)$를 넣은 값이 균등분포를 따른다.

역변환 법칙(inverse transform law): 확률변수 $X$에 대해 $F_X(Y) \sim U$이면 $Y \sim X$다. 이것을 (2)에 쓰면 $\tau(x) \sim B$이고, (1)에 넣으면 다음을 얻는다.

$$
\text{AUC} = \mathbb{E}_x\big[P(A > B)\big] = P(A > B)
$$

**결과.** AUROC는 무작위로 고른 양성 표본의 점수가 무작위로 고른 음성 표본의 점수보다 높을 확률이다. 교수님은 두 표본을 골랐을 때 대소 순서를 얼마나 정확하게 매기는지의 확률 정도로 이해하면 된다고 했다 [30:03] [30:34].

### 기대 시험 제곱오차의 편향 분산 분해 (06강 4~7쪽)

**출발.** 레이블은 $y = h(\mathbf{x}) + \epsilon$이다. $h_D(\mathbf{x})$는 훈련 세트 $D$로 학습한 예측, $\bar h(\mathbf{x}) = \mathbb{E}_D[h_D(\mathbf{x})]$는 평균 예측, $\bar y(\mathbf{x}) = \mathbb{E}_{y \mid \mathbf{x}}[y]$는 기대 레이블이다.

**1단계: 평균 예측을 빼고 더한다.**

$$
\begin{aligned}
\mathbb{E}_{\mathbf{x},y,D}\big[(h_D(\mathbf{x}) - y)^2\big] &= \mathbb{E}_{\mathbf{x},y,D}\Big[\big((h_D(\mathbf{x}) - \bar h(\mathbf{x})) + (\bar h(\mathbf{x}) - y)\big)^2\Big] \\
&= \mathbb{E}_{\mathbf{x},D}\big[(h_D(\mathbf{x}) - \bar h(\mathbf{x}))^2\big] + 2\,\mathbb{E}_{\mathbf{x},y,D}\big[(h_D(\mathbf{x}) - \bar h(\mathbf{x}))(\bar h(\mathbf{x}) - y)\big] + \mathbb{E}_{\mathbf{x},y}\big[(\bar h(\mathbf{x}) - y)^2\big]
\end{aligned}
$$

가운데 항은 0이다.

$$
\begin{aligned}
\mathbb{E}_{\mathbf{x},y,D}\big[(h_D(\mathbf{x}) - \bar h(\mathbf{x}))(\bar h(\mathbf{x}) - y)\big] &= \mathbb{E}_{\mathbf{x},y}\big[\mathbb{E}_D[h_D(\mathbf{x}) - \bar h(\mathbf{x})]\,(\bar h(\mathbf{x}) - y)\big] \\
&= \mathbb{E}_{\mathbf{x},y}\big[(\mathbb{E}_D[h_D(\mathbf{x})] - \bar h(\mathbf{x}))(\bar h(\mathbf{x}) - y)\big] \\
&= \mathbb{E}_{\mathbf{x},y}\big[(\bar h(\mathbf{x}) - \bar h(\mathbf{x}))(\bar h(\mathbf{x}) - y)\big] \\
&= \mathbb{E}_{\mathbf{x},y}[0] = 0
\end{aligned}
$$

- 첫째 줄: $D$에 대한 기댓값을 안쪽으로 넣는다. $\bar h(\mathbf{x}) - y$에는 $D$가 없다.
- 셋째 줄: $\mathbb{E}_D[h_D(\mathbf{x})] = \bar h(\mathbf{x})$라서 괄호가 0이다.

남은 첫 항이 분산이다.

**2단계: 기대 레이블을 빼고 더한다.**

$$
\begin{aligned}
\mathbb{E}_{\mathbf{x},y}\big[(\bar h(\mathbf{x}) - y)^2\big] &= \mathbb{E}_{\mathbf{x},y}\Big[\big((\bar h(\mathbf{x}) - \bar y(\mathbf{x})) + (\bar y(\mathbf{x}) - y)\big)^2\Big] \\
&= \mathbb{E}_{\mathbf{x},y}\big[(\bar y(\mathbf{x}) - y)^2\big] + \mathbb{E}_{\mathbf{x}}\big[(\bar h(\mathbf{x}) - \bar y(\mathbf{x}))^2\big] + 2\,\mathbb{E}_{\mathbf{x},y}\big[(\bar h(\mathbf{x}) - \bar y(\mathbf{x}))(\bar y(\mathbf{x}) - y)\big]
\end{aligned}
$$

첫 항은 잡음, 둘째 항은 제곱편향이고, 셋째 항은 0이다.

$$
\begin{aligned}
\mathbb{E}_{\mathbf{x},y}\big[(\bar h(\mathbf{x}) - \bar y(\mathbf{x}))(\bar y(\mathbf{x}) - y)\big] &= \mathbb{E}_{\mathbf{x}}\big[\mathbb{E}_{y \mid \mathbf{x}}[\bar y(\mathbf{x}) - y]\,(\bar h(\mathbf{x}) - \bar y(\mathbf{x}))\big] \\
&= \mathbb{E}_{\mathbf{x}}\big[(\bar y(\mathbf{x}) - \mathbb{E}_{y \mid \mathbf{x}}[y])(\bar h(\mathbf{x}) - \bar y(\mathbf{x}))\big] \\
&= \mathbb{E}_{\mathbf{x}}\big[(\bar y(\mathbf{x}) - \bar y(\mathbf{x}))(\bar h(\mathbf{x}) - \bar y(\mathbf{x}))\big] \\
&= \mathbb{E}_{\mathbf{x}}[0] = 0
\end{aligned}
$$

- 첫째 줄: 입력을 고정하고 레이블에 대해 먼저 평균 낸다. $\bar h(\mathbf{x}) - \bar y(\mathbf{x})$는 입력만의 함수다.
- 셋째 줄: $\mathbb{E}_{y \mid \mathbf{x}}[y] = \bar y(\mathbf{x})$라서 괄호가 0이다.

**결과.**

$$
\underbrace{\mathbb{E}_{\mathbf{x},y,D}\big[(h_D(\mathbf{x}) - y)^2\big]}_{\text{Expected Test Error}}
= \underbrace{\mathbb{E}_{\mathbf{x},D}\big[(h_D(\mathbf{x}) - \bar h(\mathbf{x}))^2\big]}_{\text{Variance}}
+ \underbrace{\mathbb{E}_{\mathbf{x},y}\big[(\bar y(\mathbf{x}) - y)^2\big]}_{\text{Noise}}
+ \underbrace{\mathbb{E}_{\mathbf{x}}\big[(\bar h(\mathbf{x}) - \bar y(\mathbf{x}))^2\big]}_{\text{Bias}^2}
$$

장표 첫머리의 식은 잡음 항을 $\sigma_\epsilon$으로 적었다(4쪽).

### 위험률에서 분포 복원: λ = f/S, S = exp(−Λ) (07강 37~39쪽)

**출발.** $S(t) = \mathbb{P}(T > t) = 1 - F(t)$, $f(t) = F'(t) = -S'(t)$, $S(t) = \int_t^\infty f(s)\,ds$다(37쪽).

$$
\begin{aligned}
\lambda(t) &= \lim_{h \to 0^{+}} \frac{\mathbb{P}(t \le T < t + h \mid T \ge t)}{h} = \frac{f(t)}{S(t)} \\
\frac{d}{dt}\log S(t) &= \frac{S'(t)}{S(t)} = \frac{-f(t)}{S(t)} = -\lambda(t) \quad\Rightarrow\quad \lambda(t) = -\frac{d}{dt}\log S(t)
\end{aligned}
$$

- 첫째 줄: 교수님은 조건부확률을 결합확률을 조건의 확률로 나눈 것으로 바꿨다. $t \le T < t + h$이면 $T \ge t$는 저절로 만족하므로 결합확률에서 조건을 지우고, $h$로 나눈 극한이 $f(t)$, 분모 $\mathbb{P}(T \ge t)$가 $S(t)$가 된다 [51:57] [52:43].
- 둘째 줄: 로그의 미분에 $S' = -f$를 넣는다(38쪽).

$$
\begin{aligned}
\Lambda(t) &= \int_0^t \lambda(s)\,ds = -\log S(t) \\
S(t) &= \exp\{-\Lambda(t)\}, \qquad f(t) = \lambda(t)\exp\{-\Lambda(t)\}
\end{aligned}
$$

**결과.** 위험률은 음수가 아니고, 생존함수나 누적 위험함수처럼 분포를 하나로 정한다(38~39쪽). 생존함수는 단조 감소, 위험 함수는 단조 증가여야 하지만 위험률은 그럴 필요가 없어서, 위험률을 모델링한 뒤 이 식으로 생존함수를 구한다 [1:10:04] [1:10:23]. 위험률만 잘 배워도 충분하다 [1:10:51].

### 꼬리 적분으로 기대수명 구하기 (07강 40~41쪽)

**출발.** $X$는 음수가 아닌 연속확률변수다.

$$
\begin{aligned}
\mathbb{E}[X] &= \int_0^\infty x f(x)\,dx \\
&= \int_0^\infty \left( \int_0^x 1\,ds \right) f(x)\,dx = \int_0^\infty \int_0^x f(x)\,ds\,dx \\
&= \int_0^\infty \int_s^\infty f(x)\,dx\,ds = \int_0^\infty P(X \ge s)\,ds = \int_0^\infty \{1 - F(s)\}\,ds
\end{aligned}
$$

- 둘째 줄: $x$를 $\int_0^x 1\,ds$로 바꿔 쓰고 $f(x)$를 안쪽 적분에 넣는다.
- 셋째 줄: 장표의 영역 그림처럼 같은 영역 $0 \le s \le x$를 $s$ 기준으로 다시 써서 적분 순서를 바꾸면, 안쪽 적분이 오른쪽 꼬리 확률이 된다.

**결과.** $X = T$로 두면 $\mathbb{E}[T] = \int_0^\infty S(u)\,du$다(40쪽).

### 우측 검열 자료의 우도 (07강 49~50쪽, 53쪽)

**출발.** 사건을 관측한 표본($\delta = 1$)의 우도는 $P(T = \tau; \theta) = f(\tau; \theta)$, 검열 표본($\delta = 0$)의 우도는 $P(T > \tau; \theta) = S(\tau; \theta)$다. 검열 시점까지 사건이 없었다는 부분 정보를 알기 때문이다(49쪽).

$$
\begin{aligned}
\mathcal{L}(\theta; \mathcal{D}) &= P(\tau_1, \delta_1, \dots, \tau_n, \delta_n; \theta) = \prod_{i=1}^n P(\tau_i, \delta_i; \theta) \\
&= \prod_{i=1}^n P(T = \tau_i; \theta)^{\delta_i} \cdot P(T > \tau_i; \theta)^{1 - \delta_i} \\
&= \prod_{i=1}^n f(\tau_i; \theta)^{\delta_i} \cdot S(\tau_i; \theta)^{1 - \delta_i}
\end{aligned}
$$

- 둘째 줄: $\delta_i = 1$이면 첫 인자만, $\delta_i = 0$이면 둘째 인자만 계산되게 만든 식이다 [1:27:11].

**결과.** 공변량이 있으면 $\mathcal{L}(\theta; \mathcal{D}) = \prod_{i=1}^n f(\tau_i \mid x_i; \theta)^{\delta_i} \cdot S(\tau_i \mid x_i; \theta)^{1 - \delta_i}$이고, 문제는 $f$, $S$, $\lambda$를 $x$와 $t$의 함수로 추정하는 것이 된다(53쪽). 교수님은 위험률에서 $S$와 $f$를 구해 이 식에 넣으면 된다는 개념을 알아야 한다고 했다 [1:38:00] [1:38:58].

### 상수 위험률의 최대우도 추정 (07강 42~43쪽, 51쪽)

**출발.** $\lambda(t) = \lambda$이면 $\Lambda(t) = \lambda t$, $S(t) = \exp\{-\Lambda(t)\} = e^{-\lambda t}$, $f(t) = -S'(t) = \lambda e^{-\lambda t}$이고, 사건 시간은 지수분포를 따른다(43쪽).

$$
\begin{aligned}
\log \mathcal{L}(\lambda; \mathcal{D}) &= \sum_{i=1}^n \Big[ \delta_i \log f(\tau_i; \lambda) + (1 - \delta_i) \log S(\tau_i; \lambda) \Big] \\
&= \sum_{i=1}^n \Big[ \delta_i (\log \lambda - \lambda \tau_i) + (1 - \delta_i)(-\lambda \tau_i) \Big] \\
&= \log \lambda \cdot \sum_{i=1}^n \delta_i - \lambda \cdot \sum_{i=1}^n \tau_i \\
\therefore\; \hat{\lambda}_{MLE} &= \frac{\sum_{i=1}^n \delta_i}{\sum_{i=1}^n \tau_i}
\end{aligned}
$$

- 둘째 줄: $f(\tau_i; \lambda) = \lambda \exp(-\lambda \tau_i)$, $S(\tau_i; \lambda) = \exp(-\lambda \tau_i)$를 넣는다.
- 넷째 줄: $\lambda$로 미분해 0이 되는 점을 찾는다 [1:32:28] [1:32:43].

**결과.** 분자는 사건 수, 분모는 사건과 검열을 모두 포함한 관측 시간의 합이다(51쪽). 모든 사건을 관측하면 관측 시간 평균의 역수가 되는데, 검열이 있으면 분모에 검열 시간도 들어가고 분자에는 사건이 일어난 표본만 센다 [1:20:16] [1:32:53] [1:33:03].

### 지수 회귀의 로그우도 (07강 57~58쪽)

**출발.** 비례 위험 모형에서 기저 위험률을 상수로 둔다: $\lambda_i = \lambda \exp(\beta^\top x_i)$. $\lambda = \exp(\beta_0)$로 두면 $\lambda_i = \exp(\tilde{\beta}^\top \tilde{x}_i)$, $\tilde{\beta} = (\beta_0, \beta)$, $\tilde{x} = (1, x)$이고, $T_i \mid x_i \sim \text{Exp}(\lambda_i)$다(57쪽). 교수님은 로지스틱 회귀의 편향 항처럼 상수를 포함해 쓰는 표기라고 설명했다 [2:12:03] [2:12:17].

$$
\begin{aligned}
\log \mathcal{L}(\tilde{\beta}; \mathcal{D}) &= \sum_{i=1}^n \Big[ \delta_i (\log \lambda_i - \lambda_i \tau_i) + (1 - \delta_i)(-\lambda_i \tau_i) \Big] \\
&= \sum_{i=1}^n \Big[ \delta_i \log \lambda_i - \lambda_i \tau_i \Big] \\
&= \sum_{i=1}^n \Big[ \delta_i \cdot \tilde{\beta}^\top \tilde{x}_i - \tau_i \cdot \exp(\tilde{\beta}^\top \tilde{x}_i) \Big]
\end{aligned}
$$

**결과.** $\tilde{\beta}$는 닫힌 형태로 구할 수 없어 반복법을 쓴다(58쪽). 교수님은 이 식을 $\beta$로 미분해 0이 되는 점은 손으로 풀 수 없고, 우도를 세운 뒤 경사 상승법으로 $\beta$를 찾으면 된다고 했다 [1:50:34] [1:51:21]. $x_i$, $\delta_i$, $\tau_i$는 데이터에서 관측한 값이고 $\beta$가 학습할 파라미터다 [2:05:29] [2:07:09].

### AFT의 생존함수, 위험률, 우도 (07강 66~71쪽)

**출발.** $Y_i = \log T_i = \beta^\top x_i + W_i = \eta_i + W_i$이고, $W_i$는 평균이 0인 오차 분포를 따른다(66쪽). $T_{0i} = \exp(W_i)$로 두면 $T_i = \exp(\eta_i) T_{0i}$다(67쪽).

$$
\begin{aligned}
S_i(t) &= P(T_i > t) = P(e^{\eta_i} T_0 > t) = P(T_0 > e^{-\eta_i} t) = S_0(e^{-\eta_i} t) \\
\lambda_i(t) &= S_0'(e^{-\eta_i} t) \cdot e^{-\eta_i} \;\to\; \lambda_i(t) = \lambda_0(e^{-\eta_i} t) \cdot e^{-\eta_i}
\end{aligned}
$$

- 첫째 줄: 생존함수의 정의에 $T_i = e^{\eta_i} T_0$를 넣고 양변을 $e^{\eta_i}$로 나눈다(68쪽).
- 둘째 줄: 69쪽은 $S_i(t) = S_0(e^{-\eta_i} t)$를 미분해 $\lambda_i(t) = S_i'(t) = S_0'(e^{-\eta_i} t) \cdot e^{-\eta_i} = \lambda_0(e^{-\eta_i} t) \cdot e^{-\eta_i}$로 적었다. 38쪽의 $\lambda = -S'/S$로 읽으면 같은 결과다. 비교로 PH는 $\lambda_i(t) = \lambda_0(t) e^{\eta_i}$다.

로그정규 AFT는 $W_i \sim \mathcal{N}(0, \sigma^2)$로, $Y$가 정규분포를 따르면 $T$는 로그정규분포를 따른다(70쪽). $Y_i = \log T_i = \beta^\top x_i + \sigma W_i$로 쓰면 우도는 다음과 같다(71쪽).

$$
\mathcal{L}(\beta, \sigma; \mathcal{D}) = \prod_{i=1}^n f_i(\tau_i)^{\delta_i} \cdot S(\tau_i)^{1-\delta_i} = \prod_{i=1}^n \lambda_i(\tau_i)^{\delta_i} \cdot S(\tau_i), \qquad S(\tau_i) = 1 - F(\tau_i) = 1 - \Phi\left[\frac{y_i - \beta^\top x_i}{\sigma}\right]
$$

**결과.** 공변량은 사건 시간을 $e^{\eta_i}$배로 늘이거나 줄여, $\beta^\top x_i$에 따라 사건이 빨라지기도 늦어지기도 한다 [2:44:28] [2:44:31]. 교수님은 $Y$가 어디서 나왔고 소문자 $y_i$가 무엇을 뜻하는지는 이해해야 한다고 했다 [2:36:29]. 사건 시간을 로그로 바꿔 선형회귀처럼 풀되, 검열 표본의 값은 그 지점에서 관측한 값이 아니라 실제 값이 그보다 크다는 것만 알려 준다 [2:36:52] [2:37:16] [2:37:38].

## 시험 직전 필수 용어집

| 용어 | 뜻 | 식 |
|---|---|---|
| 홀드아웃 시험 세트 (05강) | 학습, 초매개변수 튜닝, 조기 종료에 쓰지 않고 새 표본의 성능을 재려고 남겨 둔 자료 | |
| 혼동행렬 (05강) | 실제 레이블과 예측 레이블을 비교한 2×2 표 | $TP$, $FN$, $FP$, $TN$ |
| 정확도, 정밀도, 재현율 (05강) | 전체 중 맞힌 비율, 양성 예측 중 실제 양성 비율, 실제 양성 중 찾아낸 비율 | $\frac{TP+TN}{TP+FN+FP+TN}$, $\frac{TP}{TP+FP}$, $\frac{TP}{TP+FN}$ |
| 임계값 (05강) | 연속 예측값을 이진 예측으로 바꾸는 기준 | |
| F1 점수 (05강) | 정밀도와 재현율의 조화평균 | $2 \cdot \frac{\text{precision} \cdot \text{recall}}{\text{precision} + \text{recall}}$ |
| AUROC (05강) | 임계값을 바꾸며 그린 (FPR, TPR) 곡선의 면적 | $P(A > B)$ |
| AUPRC (05강) | 임계값을 바꾸며 그린 (Recall, Precision) 곡선의 면적. 널 모델은 레이블 비율 정도 | |
| 편향 (06강) | 학습 알고리즘의 잘못된 가정에서 오는 오차 | $\mathbb{E}_{\mathbf{x}}[(\bar h(\mathbf{x}) - \bar y(\mathbf{x}))^2]$ |
| 분산 (06강) | 훈련 세트의 작은 변동에 민감해서 생기는 오차 | $\mathbb{E}_{\mathbf{x},D}[(h_D(\mathbf{x}) - \bar h(\mathbf{x}))^2]$ |
| 잡음 (06강) | 데이터에 원래 있는 잡음으로 줄일 수 없다 | $\mathbb{E}_{\mathbf{x},y}[(\bar y(\mathbf{x}) - y)^2]$ |
| 경험적 위험 최소화 (06강) | 경험적 손실에 정규화항을 더해 최소화한다 | $\min_{\mathbf{w}} \frac{1}{n}\sum_{i=1}^{n} \ell(h(\mathbf{x}_i;\mathbf{w}), y_i) + \lambda \cdot \mathcal{R}(\mathbf{w})$ |
| 과소적합 (06강) | 훈련 데이터의 관련 정보를 담지 못한 상태. 훈련 오차와 시험 오차가 모두 높다 | |
| 과적합 (06강) | 훈련 세트에만 있는 패턴으로 판단하는 상태(외우기). 훈련 오차는 계속 내려가고 시험 오차는 오른다 | |
| 스윗 스팟 (06강) | 오차 곡선에서 시험 오차나 검증 오차가 가장 낮은 지점 | |
| K겹 교차검증 (06강) | $K$개로 나눠 하나씩 돌아가며 검증하고 검증 오차를 평균 낸다 | $\frac{1}{K}\sum_{k=1}^{K} R_{emp}(f^{(k)};\mathcal{D}^{(k)}_{valid})$ |
| 층화 교차검증 (06강) | 폴드마다 클래스 비율을 같게 나눈다 | |
| 조기 종료 (06강) | 수렴하지 않았어도 $M$번의 경사 단계 뒤에 최적화를 멈춘다 | $\mathbf{w} \leftarrow \mathbf{w} - \alpha g(\mathbf{w})$ |
| 학습 곡선 (06강) | 훈련 표본 수에 따른 훈련 오차와 검증 오차. Regime 1은 고분산, Regime 2는 고편향 | |
| 우측 검열 (07강) | 관심 사건을 관측하기 전에 검열이 일어난 경우 | $\tau = \min(t, c)$, $\delta = \mathbb{I}(t \le c)$ |
| 독립 검열 (07강) | 공변량이 주어지면 사건 시간과 검열 시간이 독립이라는 가정 | $P(T, C \mid X = \mathbf{x}) = P(T \mid X = \mathbf{x})\,P(C \mid X = \mathbf{x})$ |
| 위험 함수, 생존함수 (07강) | $t$ 전에, $t$ 뒤에 사건이 일어날 확률 | $R(t \mid \mathbf{x}) = \mathbb{P}(T \le t \mid \mathbf{x})$, $S(t \mid \mathbf{x}) = 1 - R(t \mid \mathbf{x})$ |
| 위험률 (07강) | $t$까지 살아 있다는 조건에서 $t$의 순간 사건 비율 | $\lambda(t) = \frac{f(t)}{S(t)} = -\frac{d}{dt}\log S(t)$ |
| 누적 위험함수 (07강) | $t$까지 쌓인 위험률 | $\Lambda(t) = \int_0^t \lambda(s)\,ds = -\log S(t)$ |
| 기대수명 (07강) | 사건 시간의 기댓값 | $\mathbb{E}[T] = \int_0^\infty S(u)\,du$ |
| 상수 위험률 (07강) | 위험률이 시간에 무관하면 사건 시간은 지수분포를 따른다 | $S(t) = e^{-\lambda t}$, $f(t) = \lambda e^{-\lambda t}$ |
| 우도 (07강) | 관측 자료를 고정한 모수의 함수. 확률분포가 아니다 | $\mathcal{L}(\theta) = P(X = x; \theta)$ |
| 비례 위험 모형 (07강) | 공통 기저 위험률에 공변량에 따른 배수를 곱한다 | $\lambda_i(t) = \lambda_0(t)\exp(\beta^\top x_i)$ |
| 지수 회귀 (07강) | 기저 위험률이 상수인 비례 위험 모형 | $\lambda_i = \exp(\tilde{\beta}^\top \tilde{x}_i)$ |
| 위험비 (07강) | 두 대상의 위험률 비. 비례 위험 모형에서 시간에 대해 상수 | $\lambda_1(t)/\lambda_2(t)$ |
| 위치 척도 분포족 (07강) | $X$와 같은 분포족의 $Y$가 $Y = a + bX$로 쓰이는 분포족 | $Y = a + bX$ |
| 가속 실패 시간 모형 (07강) | 로그 사건 시간에 회귀 구조를 둔다 | $Y_i = \log T_i = \beta^\top x_i + W_i$, $S_i(t) = S_0(e^{-\eta_i} t)$ |
| 로그정규 AFT (07강) | 오차가 정규분포인 AFT로, $T$가 로그정규분포를 따른다 | $W_i \sim \mathcal{N}(0, \sigma^2)$ |
| 콕스 모형 (07강, 시험 제외) | 기저 위험률 $\lambda_0(t)$에 모양 가정을 두지 않는 준모수 비례 위험 모형. 부분우도로 추정한다 | $\prod_j \frac{\exp(\beta^\top x_j)}{\sum_{k \in R(t_j)} \exp(\beta^\top x_k)}$ |
| 판별 모델 (08강) | 조건부 분포를 배운다. 레이블끼리 확률을 나눠 가져 이상한 입력을 거부할 수 없다 | $p_\theta(y \mid x)$ |
| 생성 모델 (08강) | 입력 자체의 분포를 배운다. 모든 입력이 확률을 나눠 가져 이상한 입력에 작은 확률을 줄 수 있다 | $p_\theta(x)$ |
| 자기회귀 모델 (08강) | 결합분포를 앞부분이 주어졌을 때의 조건부분포 곱으로 나눈다 | $p(x) = \prod_{t=1}^{T} p(x_t \mid x_{t-1}, \dots, x_1)$ |
| 확산 모델 (08강) | 고정된 잡음 추가 과정을 학습한 디코더로 되돌린다. 음의 ELBO $L$을 줄여 학습한다 | $\mathbb{E}_{q(\mathbf{x}_0)}[-\log p_\theta(\mathbf{x}_0)] \le L$ |

## 교수님이 시험·과제에 관해 한 말

녹음 전사에서 확인한 말만 모았다. 시각은 그 강의 녹음 기준이다.

| 강 | 시각 | 구분 | 내용 |
|---|---|---|---|
| 05강 | [29:59] [30:34] | 공부 방향 | AUROC의 확률 해석 유도는 관심 있는 학생이 보면 된다. 두 표본의 대소 순서를 얼마나 정확히 매기는지의 확률 정도로 이해하면 된다. |
| 07강 | [1:09:19] [1:10:51] | 공부 방향 | 위험률 식을 전부 직접 유도할 수 있어야 하는 것은 아니다. 위험률만 알면 밀도, 생존함수, 위험 함수를 모두 구할 수 있어서 위험률만 잘 모델링해도 충분하다. |
| 07강 | [1:14:38] | 과제 | 지수분포의 $\lambda$를 최대우도로 추정하는 문제(관측값 3.3, 3.1, 2.5, 5, 4.3)가 첫 수업의 첫 숙제였다. |
| 07강 | [1:38:35] [1:38:58] | 공부 방향 | 생존 분석에서 손으로 풀리는 형태는 지수분포 같은 몇 개뿐이라, 개념이 어떻게 적용되는지를 알아야 한다. |
| 07강 | [1:50:34] [1:51:00] | 공부 방향 | 지수 회귀의 로그우도를 $\beta$로 미분해 0이 되는 점은 손으로 못 푼다. 미분 방정식 푸는 기술을 가르치려는 것이 아니고, 우도를 세우면 문제가 해결된다. |
| 07강 | [1:58:07] [1:58:11] | 시험에 안 냄 | 학생 질문에 답하며 벡터 미분을 하라고는 하지 않겠다고 했다. |
| 07강 | [1:58:24] | 과제 | 이어서 GPT와 같이 해 보면 된다며 숙제가 나온다고 했다. |
| 07강 | [2:35:55] | 과제 | AFT 모형은 숙제로 낸다. |
| 07강 | [2:36:07] [2:36:13] | 시험 | AFT에서 $\beta^\top x$가 들어간 식을 직접 다 유도하는 것은 시험에 내지 않고, 참거짓 정도는 낼 수 있다. |
| 07강 | [2:36:29] [2:36:41] | 공부 방향 | $Y$가 어디서 나왔고 소문자 $y_i$가 무엇을 뜻하는지는 이해해야 한다. 숙제에서 AFT를 구현하면 사건 시간을 로그로 바꿔 선형회귀처럼 풀어야 하기 때문이다. |
| 07강 | [2:58:22] | 시험에 안 냄 | 콕스 비례 위험 모형은 시험에 내지 않는다. 관심 있으면 찾아보라고 했다. |
| 07강 | [2:59:44] | 시험에 안 냄 | 다음 시간(08강)은 시험과 관계없이 가벼운 마음으로 들으면 된다. |
| 08강 | [57:32] [58:07] | 공부 방향 | 확산 모델의 우도를 변분 방법으로 유도하는 과정은 몰라도 되고, 관심 있는 학생이 보면 된다. |
| 08강 | [1:10:36] | 기말고사 | 녹음이 "저희 기말고사는"에서 끝나 기말고사 안내는 확인하지 못했다. |

05강부터 08강 녹음에는 기말고사 형식에 관한 말이 없다.
