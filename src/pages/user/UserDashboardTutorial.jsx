// src/pages/user/UserDashboardTutorial.jsx
import React, { useState } from "react";

export default function UserDashboardTutorial({ isOpen, onClose, currentTab, onTabChange }) {
  const [step, setStep] = useState(0);

  const TUTORIAL_STEPS = [
    {
      title: "Bienvenue dans MGShop !",
      description: "Découvrez comment utiliser votre tableau de bord personnel. Ce tutoriel vous guidera à travers les différentes sections.",
      tab: null,
      highlight: null,
      details: "Nous avons plusieurs onglets à explorer : Boutique, Commandes, et Analytics.",
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24"><path fill="#361fff" d="M12 2c1.1 0 2 .9 2 2s-.9 2-2 2s-2-.9-2-2s.9-2 2-2m3.9 6.1c-.4-.4-1.1-1.1-2.4-1.1H11C8.2 7 6 4.8 6 2H4c0 3.2 2.1 5.8 5 6.7V22h2v-6h2v6h2V10.1l4 3.9l1.4-1.4z"/></svg>
    },
    {
      title: "Boutique",
      description: "Parcourez nos produits et découvrez des recommandations personnalisées grâce à notre système IA intelligent.",
      tab: null,
      highlight: null,
      details: "Notre IA apprend de vos interactions pour vous proposer les meilleurs produits basés sur vos préférences.",
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24"><g fill="none" fill-rule="evenodd" clip-rule="evenodd"><path fill="#020202" d="M12.382 9.197a2.468 2.468 0 0 0 3.857-1.44a3 3 0 0 0 3.817.6a5.5 5.5 0 0 0 .1 3.218a.302.302 0 0 0 .6-.06a8.7 8.7 0 0 0 .1-3.807c1.11-1.33.57-3.058 0-4.567A5.4 5.4 0 0 0 18.747.433c-.869-.68-12.64-.44-15.019-.09a.34.34 0 1 0 .1.67c.64-.08 1.589-.14 2.668-.17a15 15 0 0 0-.87 3.787a10 10 0 0 1-3.377.28a5 5 0 0 0-.8.08a24 24 0 0 1 1.47-3.618a.31.31 0 0 0-.57-.21a13 13 0 0 0-1 2.059c-2.667 5.566 2.2 7.075 4.178 4.397c.63 1 .91 1.699 2.168 1.868a3.4 3.4 0 0 0 2.289-.56a3.2 3.2 0 0 0 1.089-1.158a3.7 3.7 0 0 0 1.309 1.429m5.816-7.995a4.37 4.37 0 0 1 1.699 2.239c.497.976.61 2.102.32 3.158a1.938 1.938 0 0 1-2.938.55c-1.16-1.38-1-1.37-.95-1.68c.66 0 1.33-.08 1.999-.09a.34.34 0 1 0 0-.68l-1.999-.06a17.7 17.7 0 0 0-.61-3.646c.81 0 1.48.1 2 .16c.199.03.429.17.479.1zM14.98.992a23 23 0 0 0 .24 3.718l-3.627-.1c.1-1.244.1-2.494 0-3.737c1.209-.01 2.388.03 3.387.12M7.236.823h3.657a20.7 20.7 0 0 0-.39 3.688a18.5 18.5 0 0 0-3.727-.1c.21-.83.46-3.587.46-3.587M4.817 7.099a2.09 2.09 0 0 1-2.468.89c-1-.38-1.129-1.31-1-2.339q.45-.045.9 0a10 10 0 0 0 3.348 0c-.02.56-.5.97-.78 1.45m4.557.89c-.77.54-1.998.68-2.478-.11a4.2 4.2 0 0 1-.37-2.409a25 25 0 0 1 4.057.14A3.18 3.18 0 0 1 9.374 7.99m2.069-2.359c1.299 0 2.288 0 3.997-.11c.18.83-.37 2.798-1.29 2.938a2.2 2.2 0 0 1-1.998-1.209a7.3 7.3 0 0 1-.71-1.579zM23.434 17.84a.86.86 0 0 0-.78-.46c-.27-2.128-.51-3.886-2.458-3.547c0-.939-.62-1.059-1.549-1.099c-2.908 0-3.577.05-4.077.9a2.21 2.21 0 0 0-2.378 1.838a6 6 0 0 0-.15 1.999a.34.34 0 0 0 .11.67h1.939c.05.379.13.919.2 1.638q-1.102-.024-2.199.08q-.196-.736-.49-1.439a.32.32 0 0 0-.37 0c-.25.17-.17.14.87 3.997c.05.428.196.838.43 1.2c.45.469 1.689.34 2.208.35q2.566.094 5.126-.08c.61-.05 2.059.279 2.459-.52a15.8 15.8 0 0 0 .999-3.458c.09-.59.48-1.359.11-2.068m-7.874-4.237q1.791.232 3.597.24a6 6 0 0 1-.09.65s-3.557.1-3.757 0s-.21-.09-.22-.18a.71.71 0 0 1 .47-.71m-2.878 3.798q.22-.727.53-1.42c.549-1.398.249-1.138 1.148-1.588a1 1 0 0 0 .6.87c.533.2 1.1.295 1.669.28c1.998.139 3.327.489 3.507-1q.167.01.33.05c.08 0 .73-.06 1.409 2.628a69 69 0 0 0-9.193.18m5.436.67q-.135.848-.14 1.708c-1.2-.09-1.5 0-2.548-.05l-.18-.62c-.49-1.099-.43-.909-.45-.999c1.35-.05 2.108-.07 3.318-.04m4.067 1.548c-.18.67-.29 1.36-.46 1.999c-.48 1.818 0 .91-1.999 1.099c-2.208.209-4.426.3-6.645.27l-.81-2.498q1.078.042 2.14.23c.148.618.36 1.221.629 1.798c.58.53.53-1.599.52-1.679q1.213.068 2.428 0c.06.55.08 1.73.61 1.56c.529-.17.27-.26.419-1.57a6.5 6.5 0 0 0 2.069-.19a.34.34 0 0 0 0-.679a4.7 4.7 0 0 1-1.999-.06c0-.57-.07-.14-.14-1.799q1.771.1 3.518.4q-.097.57-.28 1.12"/><path fill="#0c6fff" d="M5.717 15.912c.67 0 .59-1.739.06-1.739c-.91.01-.57 1.739-.06 1.739m2.408-3.667c.1.22.31 2.328.45 3.837s.68 1.319.839 0c0-.91.07-1.889.07-1.939a6.3 6.3 0 0 0-.41-2.518a.83.83 0 0 0-.43-.35a28 28 0 0 0-4.466-.12c-.26.07-.44.36-.16.6c.08.07 3.777.51 4.107.49m-4.727 3.837c.32.75.66.71 1 0c0-.46 0-.89.06-1v-.999c-.29-1.998-.19-1.828-.42-1.938a.3.3 0 0 0-.41.24a17 17 0 0 0-.27 2.997c-.04.15 0 .42.04.7"/><path fill="#020202" d="M9.744 17.66c-.62 0-6.636-.33-7.715-.43a3.4 3.4 0 0 0-.55 0c-.18-7.464-.21-1.148-.23-8.723a.3.3 0 0 0-.599 0a66 66 0 0 0-.16 8.914c.06.51.22.79.71.87a79 79 0 0 0 8.544.05a.34.34 0 0 0 0-.68"/></g></svg>
    },
    {
      title: "Panier & Achat",
      description: "Ajoutez des produits au panier et procédez au paiement. Nous supportons plusieurs modes de paiement mobiles.",
      tab: null,
      highlight: null,
      details: "Orange Money, MVola (Telma), et Airtel Money sont disponibles pour vous.",
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24"><path fill="#5e00b1" d="M8.5 19a1.5 1.5 0 1 0 1.5 1.5A1.5 1.5 0 0 0 8.5 19M19 16H7a1 1 0 0 1 0-2h8.491a3.01 3.01 0 0 0 2.885-2.176l1.585-5.55A1 1 0 0 0 19 5H6.74a3.01 3.01 0 0 0-2.82-2H3a1 1 0 0 0 0 2h.921a1.005 1.005 0 0 1 .962.725l.155.545v.005l1.641 5.742A3 3 0 0 0 7 18h12a1 1 0 0 0 0-2m-1.326-9l-1.22 4.274a1.005 1.005 0 0 1-.963.726H8.754l-.255-.892L7.326 7ZM16.5 19a1.5 1.5 0 1 0 1.5 1.5a1.5 1.5 0 0 0-1.5-1.5"/></svg>
    },
    {
      title: "Commandes",
      description: "Suivez l'état de vos commandes en temps réel : en attente, payée, prête à récupérer, etc.",
      tab: null,
      highlight: null,
      details: "Vous pouvez voir la progression de chaque commande et les points de retrait disponibles.",
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24"><path fill="none" stroke="#fb8e2f" stroke-linecap="round" stroke-width="1.5" d="m15.578 3.382l2 1.05c2.151 1.129 3.227 1.693 3.825 2.708C22 8.154 22 9.417 22 11.942v.117c0 2.524 0 3.787-.597 4.801c-.598 1.015-1.674 1.58-3.825 2.709l-2 1.049C13.822 21.539 12.944 22 12 22s-1.822-.46-3.578-1.382l-2-1.05c-2.151-1.129-3.227-1.693-3.825-2.708C2 15.846 2 14.583 2 12.06v-.117c0-2.525 0-3.788.597-4.802c.598-1.015 1.674-1.58 3.825-2.708l2-1.05C10.178 2.461 11.056 2 12 2s1.822.46 3.578 1.382ZM21 7.5l-4 2M12 12L3 7.5m9 4.5v9.5m0-9.5l4.5-2.25l.5-.25m0 0V13m0-3.5l-9.5-5"/></svg>
    },
    {
      title: "Analytics",
      description: "Découvrez vos préférences détectées automatiquement par l'IA et vos statistiques d'achat.",
      tab: null,
      highlight: null,
      details: "Explorez votre prix préféré, vos catégories favorites et vos interactions avec les produits.",
      icon:<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 14 14"><g fill="none"><path fill="#ffdcb5" d="M9.38 1.438A2.38 2.38 0 0 0 7 3.818v6.47a2.724 2.724 0 1 0 5.439-.228c.567-.61.924-1.8.924-2.795c0-1.354-.664-2.67-1.616-3.189q.013-.126.013-.258a2.38 2.38 0 0 0-2.38-2.38m-4.76 0A2.38 2.38 0 0 1 7 3.818v6.47a2.724 2.724 0 1 1-5.439-.228C.994 9.45.636 8.26.636 7.265c0-1.354.665-2.671 1.617-3.189A2.38 2.38 0 0 1 4.62 1.438"/><path stroke="#d54164" stroke-linecap="round" stroke-linejoin="round" d="M4.62 1.438A2.38 2.38 0 0 1 7 3.818v6.47a2.724 2.724 0 1 1-5.439-.228C.994 9.45.636 8.26.636 7.265c0-1.354.665-2.671 1.617-3.189A2.38 2.38 0 0 1 4.62 1.438" stroke-width="1"/><path stroke="#d54164" stroke-linecap="round" stroke-linejoin="round" d="M3.511 5.694c-.35-.08-1.141-.599-1.26-1.611M4.97 8.365C6.398 8.205 6.963 6.699 7 6.086M2.29 8.632c-.356.28-.64.917-.731 1.427M9.38 1.438A2.38 2.38 0 0 0 7 3.818v6.47a2.724 2.724 0 1 0 5.439-.228c.567-.61.924-1.8.924-2.795c0-1.354-.664-2.67-1.616-3.189q.013-.126.013-.258a2.38 2.38 0 0 0-2.38-2.38" stroke-width="1"/><path stroke="#d54164" stroke-linecap="round" stroke-linejoin="round" d="M10.489 5.694c.35-.08 1.141-.599 1.26-1.611M9.03 8.365C7.602 8.205 7.037 6.699 7 6.086m4.71 2.546c.356.28.64.917.731 1.427" stroke-width="1"/></g></svg>
    },
    {
      title: "Statistiques Détaillées",
      description: "Dans Analytics, vous verrez vos top produits avec les taux de conversion et les scores de préférence.",
      tab: null,
      highlight: "analytics",
      details: "Ces données nous aident à améliorer nos recommandations pour vous.",
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 100 100"><path fill="#302ffb" fill-rule="evenodd" d="M2.523 5A2.5 2.5 0 0 0 0 7.5v70.29a2.5 2.5 0 0 0 1.447 2.267l31.666 14.71A2.5 2.5 0 0 0 34.19 95a2.5 2.5 0 0 0 1.032-.232l30.613-14.221l30.613 14.22A2.5 2.5 0 0 0 100 92.5V22.21a2.5 2.5 0 0 0-1.447-2.267L66.887 5.233A2.5 2.5 0 0 0 65.809 5a2.5 2.5 0 0 0-1.03.232L34.166 19.453L3.553 5.233A2.5 2.5 0 0 0 2.523 5m64.428 5.775L95 23.805v64.777L67.322 75.725zm-2.998.354l.37 64.605l-28.677 13.323l-.062-10.871q-1.498.118-3 .033l.062 10.818L5 76.193V11.418l27.275 12.67l.045 7.908a22 22 0 0 1 3.002.182l-.045-7.727z" color="#302ffb"/><path fill="#302ffb" d="m44.82 34.73l-7.012 16.994l18.381.297A18.385 18.385 0 0 0 44.82 34.73m-12.455 1.255a18.39 18.39 0 0 0-15.271 8.16a18.385 18.385 0 0 0 2.338 23.284L32.37 54.37l7.14-16.941a18.4 18.4 0 0 0-7.146-1.444m1.381 19.885L20.564 68.685a18.385 18.385 0 0 0 20.098 4.22A18.385 18.385 0 0 0 52.131 55.87z" color="#302ffb"/></svg>
    },
    {
      title: "Vous êtes prêt !",
      description: "Vous connaissez maintenant tous les onglets de votre tableau de bord. Commencez à explorer et profitez de l'expérience MGShop !",
      tab: null,
      highlight: null,
      details: "Vous pouvez relancer ce tutoriel à tout moment via la navbar.",
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 512 512"><path fill="#ac7f2a" d="M128.464 166.858c-11.63 0-21.059 10.206-21.059 22.796s9.428 22.796 21.059 22.796s21.059-10.206 21.059-22.796s-9.429-22.796-21.059-22.796m9.553 33.869c-2.757 0-4.994-2.625-4.994-5.862s2.236-5.862 4.994-5.862s4.994 2.625 4.994 5.862s-2.236 5.862-4.994 5.862m166.432-39.498c-11.391 0-20.625 10.206-20.625 22.796s9.234 22.796 20.625 22.796s20.625-10.206 20.625-22.796s-9.234-22.796-20.625-22.796m9.552 33.868c-2.638 0-4.776-2.625-4.776-5.862s2.139-5.862 4.776-5.862s4.776 2.625 4.776 5.862s-2.139 5.862-4.776 5.862m156.698-89.596c-15.197-4.125-31.697-1.085-47.546 9.552c-14.112-11.941-30.395-21.059-48.632-28.007c-32.349-11.941-70.017-16.5-121.036-16.5c-54.493 4.342-94.983 12.809-128.418 29.092q-20.19 9.77-35.822 23.448c-16.066-9.987-32.783-12.375-48.197-7.599c-14.329 4.342-26.704 14.546-34.086 27.789s-9.118 28.441-4.125 41.467s16.5 23.231 33.651 29.526c-5.428 21.928-8.25 45.158-8.684 70.776c-1.57 57.604 7.998 135.389 8.853 156.405h455.512c.115-19.254 4.075-91.488-4.752-171.385c-2.388-23.013-6.079-44.29-11.289-64.263c17.586-6.731 29.092-17.803 33.651-32.131c4.342-13.244 2.171-28.224-5.211-41.467c-7.599-13.026-19.757-22.796-33.868-26.704zM92.208 202.464c-4.559-23.013.434-42.987 13.46-58.185c11.724-13.678 29.526-22.362 48.849-24.967c19.322-2.388 38.862 1.519 53.625 11.507c16.5 11.072 26.487 28.658 27.79 51.237c4.776 80.981-123.316 100.303-143.724 20.408M245.75 317.382c-.217 3.908-.434 5.428-.651 7.599c-.434 8.033-.403 10.918.248 16.998c-10.546 11.166-18.61 12.283-23 4.817c-5.21-9.118-6.404-21.69-4.915-32.733l28.287-8.933s.465 7.259.031 12.252m36.807 15.577c0 4.125-.217 7.816-.868 11.289c-1.519 2.606-5.466 7.548-12.784 7.556s-10.401-4.245-12.789-9.673c-.651-5.862.043-23.788.478-27.695c.434-4.993.478-7.683.478-10.505c0 0 22.92 5.73 24.353 7.64s1.135 17.914 1.135 21.387zm20.94-31.747c-4.125 4.559-8.25 6.079-13.243 5.862c-3.908-.217-6.513-1.303-15.197-4.776c-8.684-3.691-13.461-4.993-19.106-5.211c-5.428-.651-11.334.74-22.796 4.776c-17.061 6.008-24.75 5.428-29.96-4.125c-7.227-13.048 2.442-30.356 16.812-34.093c-.727-1.408-1.253-2.8-1.427-4.653c-.609-13.802 10.315-24.608 27.845-27.343c16.178-2.524 35.571 2.892 39.647 17.886c1.296 4.882.286 9.467-2.862 13.418c8.495 4.155 15.904 9.541 20.504 15.245c6.513 7.816 6.731 15.632-.217 23.013zm96.044-82.016c-11.072 13.46-28.007 22.579-46.895 25.835c-41.467 6.947-79.026-14.546-86.191-56.665v-.217c-5.211-85.323 125.053-108.118 144.375-24.967c5.211 21.71.868 41.033-11.289 56.013zm-119.002 31.827c1.003 3.787-.099 7.078-3.368 10.059c-8.736 7.967-30.468 10.959-43.869 6.04c-3.754-1.377-8.346-3.99-9.012-8.627c-.314-8.481 5.565-18.46 23.019-21.184c18.379-2.865 30.834 4.923 33.23 13.712"/></svg>
    }
  ];

  if (!isOpen) return null;

  const currentStep = TUTORIAL_STEPS[step];

  const handleNext = () => {
    if (step < TUTORIAL_STEPS.length - 1) {
      setStep(step + 1);
    }
  };

  const handlePrev = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const handleFinish = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center">
      {/* Overlay semi-transparent */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleFinish}
      ></div>

      {/* Tutoriel Card */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 sm:mx-0 max-h-[90vh] overflow-y-auto animate-scaleIn">
        {/* Fermer */}
        <button
          onClick={handleFinish}
          className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition z-10"
          title="Fermer le tutoriel"
        >
          ✕
        </button>

        {/* Contenu */}
        <div className="p-8 space-y-6">
          {/* Étape / Progression */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-indigo-600">
              Étape {step + 1} / {TUTORIAL_STEPS.length}
            </span>
            <div className="flex gap-1">
              {TUTORIAL_STEPS.map((stepData, i) => (
                <div
                  key={`step-indicator-${i}`}
                  className={`h-2 w-2 rounded-full transition-all ${
                    i === step ? "bg-indigo-600 w-6" : i < step ? "bg-green-500" : "bg-gray-300"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Titre & Icône */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {currentStep.title}
            </h2>
            <p className="text-gray-600">
              {currentStep.description}
            </p>
          </div>

          {/* Détails */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
            <p className="text-sm text-indigo-900">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 72 72"><path fill="#d0cfce" d="M35.71 64.65c4.779 0 7.509-2.244 8.156-5.151h-16.31c.647 2.907 3.376 5.151 8.155 5.151z"/><path fill="#fcea2b" d="M45.203 10.655s-12.23-3.457-18.2 1.269s-6.401 15.6-6.401 15.6c.585 2.213 4.226 8.493 4.226 8.493c.54.911 2.253 7.481 3.249 11.36h15.92c.866-2.845 4.35-13.15 4.805-14.21c.584-1.363 1.58-4.016 2.083-5.017c1.21-2.409 1.166-4.533.538-7.027c-1.358-5.385-2.474-6.723-6.221-10.47z"/><path fill="#fff" d="M35.71 7.202c-8.532 0-16.5 6.752-16.5 15.28c0 1.079-.264 4.491 1.217 4.491c0 0 2.393-7.825 8.362-12.55s15.52-3.725 15.52-3.725c-.664-2.045-5.55-3.499-8.596-3.499z"/><g fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1"><path stroke-width="2" d="M52.55 23.75c0 3.985-1.785 5.908-3.754 10.5c-.503 1.172-4.211 13.38-4.211 13.38h-17.17s-2.981-11.67-3.546-12.62c-2.37-3.998-4.419-6.91-4.419-11.26C19.45 14.609 26.86 7.2 36 7.2s16.55 7.41 16.55 16.55M36 47.22V35.28m5.97 0H30.03"/><path stroke-width="1.696" d="M44.16 58.79c0 3.24-3.651 5.867-8.155 5.867S27.85 62.03 27.85 58.79z"/><path stroke-width="1.965" d="m27.99 54.98l16.02-3.47"/><path stroke-width="2" d="m38.2 56.07l5.78-1.18M28.02 51.6l5.78-1.18"/></g></svg> <span className="font-medium">{currentStep.details}</span>
            </p>
          </div>

          {/* Illustration (basée sur l'étape) */}
          <div className="bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl p-8 flex items-center justify-center min-h-40">
            <div className="text-5xl">
              {currentStep.icon}
            </div>
          </div>

          {/* Boutons de navigation */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={handlePrev}
              disabled={step === 0}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold transition ${
                step === 0
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
             <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"><path fill="#110d06" fill-rule="evenodd" d="M2.5 9.402c-2 1.155-2 4.041 0 5.196l9 5.196c1.515.875 3.317.259 4.102-1.096l1.898 1.096c2 1.155 4.5-.288 4.5-2.598V6.804c0-2.31-2.5-3.753-4.5-2.598l-1.898 1.096c-.785-1.355-2.587-1.971-4.102-1.096zM16 7.382v9.237l2.5 1.443a1 1 0 0 0 1.5-.866V6.804a1 1 0 0 0-1.5-.866z" clip-rule="evenodd"/></svg>
              Précédent
            </button>

            {step === TUTORIAL_STEPS.length - 1 ? (
              <button
                onClick={handleFinish}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold bg-green-600 text-white hover:bg-green-700 transition"
              >
                ✓ Terminer
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition"
              >
                Suivant<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"><path fill="#110d06" fill-rule="evenodd" d="M5.5 5.938a1 1 0 0 0-1.5.866v10.392a1 1 0 0 0 1.5.866L8 16.62V7.38zm2.898-.636L6.5 4.206l-.5.866l.5-.866C4.5 3.05 2 4.494 2 6.804v10.392c0 2.31 2.5 3.753 4.5 2.598l1.898-1.096c.785 1.355 2.587 1.971 4.102 1.096l9-5.196c2-1.155 2-4.041 0-5.196l-9-5.196c-1.515-.875-3.317-.259-4.102 1.096" clip-rule="evenodd"/></svg>
              </button>
            )}
          </div>

          {/* Aide supplémentaire */}
          <p className="text-xs text-gray-500 text-center">
            Vous pouvez fermer ce tutoriel à tout moment en cliquant sur la croix.
          </p>
        </div>
      </div>
    </div>
  );
}
